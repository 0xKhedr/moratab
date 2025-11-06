import { Router } from 'express';
import { Types } from 'mongoose';

import { 
    Contract,
    Payment,
} from '../models/index.js';

const contractsRouter = Router();

// Utility function to calculate fee with compound inflation
function calculateFeeWithInflation(baseFee, inflationRate, contractStartDate, paymentDate) {
    if (!inflationRate || inflationRate === 0) {
        return baseFee;
    }
    
    // Calculate years elapsed from contract start to payment date
    const startDate = new Date(contractStartDate);
    const dueDate = new Date(paymentDate);
    
    const yearsElapsed = (dueDate.getFullYear() - startDate.getFullYear()) + 
                        (dueDate.getMonth() - startDate.getMonth()) / 12;
    
    // Apply compound interest formula: baseFee × (1 + rate/100)^years
    // Use Math.floor for years to only apply increase on full year anniversaries
    const fullYears = Math.floor(yearsElapsed);
    const adjustedFee = baseFee * Math.pow(1 + (inflationRate / 100), fullYears);
    
    return Math.round(adjustedFee * 100) / 100; // Round to 2 decimal places
}


// Get expiring contracts (contracts expiring within a specified number of days, default 30)
contractsRouter.get('/expiring', async (req, res) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const daysAhead = parseInt(req.query.days) || 30;
    const futureDate = new Date(today);
    futureDate.setDate(futureDate.getDate() + daysAhead);

    const contracts = await Contract.aggregate([
        { $match: {
            end: { 
                $gt: today,  // Not expired yet
                $lte: futureDate  // Expires within the timeframe
            },
        }},
        { $lookup: {
            from: 'units',
            localField: 'unit',
            foreignField: '_id',
            pipeline: [
                { $limit: 1, },
                { $lookup: {
                    from: 'properties',
                    localField: 'property',
                    foreignField: '_id',
                    pipeline: [
                        { $limit: 1, },
                        { $project: {
                            _id: 1,
                            name: 1,
                        }},
                    ],
                    as: 'property',
                }},
                { $set: {
                    property: { $arrayElemAt: ['$property', 0], },
                }},
                { $project: {
                    _id: 1,
                    name: 1,
                    position: 1,
                    property: 1,
                }},
            ],
            as: 'unit',
        }},
        { $set: {
            unit: { $arrayElemAt: ['$unit', 0], },
        }},
        { $sort: {
            end: 1,  // Sort by end date, soonest first
        }},
    ]);

    res.status(200).json({
        status: 'success',
        message: `Fetched ${contracts.length} expiring contracts`,
        data: { contracts, },
    });
});

contractsRouter.get('/', async (req, res) => {
    const contracts = await Contract.find({}, {}, {
        lean: true,
    });
    
    res.status(200).json({
        status: 'success',
        message: `Fetched ${contracts.length} contracts`,
        data: { contracts, },
    });
});

contractsRouter.get('/:contractId', async (req, res) => {
    const contract = (await Contract.aggregate([
        { $match: {
            _id: { $eq: new Types.ObjectId(req.params.contractId), },
        }},
        { $lookup: {
            from: 'units',
            localField: 'unit',
            foreignField: '_id',
            pipeline: [
                { $limit: 1, },
                { $project: {
                    name: 1,
                    position: 1,
                }},
            ],
            as: 'unit',
        }},
        // { $lookup: {
        //     from: 'clients',
        //     localField: 'client',
        //     foreignField: '_id',
        //     pipeline: [
        //         { $limit: 1, },
        //         { $project: {
        //             name: 1,
        //         }},
        //     ],
        //     as: 'client',
        // }},
        { $set: {
            unit: { $arrayElemAt: ['$unit', 0], },
            // client: { $arrayElemAt: ['$client', 0], },
        }},
    ]))[0] ?? null;

    res.status(200).json({
        status: 'success',
        data: { contract, },
    });
});

contractsRouter.patch('/:contractId', async (req, res) => {
    // Convert date strings to Date objects if they exist
    const updateData = { ...req.body };
    if (updateData.start) {
        updateData.start = new Date(updateData.start);
    }
    if (updateData.end) {
        updateData.end = new Date(updateData.end);
    }

    const contractUpdate = await Contract.updateOne({
        _id: req.params.contractId,
    }, {
        $set: updateData,
    });

    // Get the updated contract
    const updatedContract = await Contract.findById(req.params.contractId);
    
    if (!updatedContract) {
        return res.status(404).json({
            status: 'fail',
            message: 'Contract not found',
            data: null,
        });
    }

    // If start or end dates changed, regenerate all future unpaid payments
    if (updateData.start || updateData.end) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Delete all future unpaid payments
        await Payment.deleteMany({
            contract: req.params.contractId,
            'due.date': { $gte: today },
            actual: { $exists: false }
        });

        // Regenerate payments from today until contract end
        const payments = [];
        let currentDate = new Date(Math.max(today.getTime(), new Date(updatedContract.start).getTime()));
        currentDate.setHours(0, 0, 0, 0);
        
        const endDate = new Date(updatedContract.end);
        endDate.setHours(0, 0, 0, 0);

        while (currentDate <= endDate) {
            // Calculate fee with inflation based on years from contract start
            const adjustedFee = calculateFeeWithInflation(
                updatedContract.fee,
                updatedContract.inflationRate || 0,
                updatedContract.start,
                currentDate
            );
            
            payments.push({
                contract: req.params.contractId,
                due: {
                    date: new Date(currentDate),
                    amount: adjustedFee
                },
                purpose: updatedContract.purpose,
                extras: updatedContract.extras || []
            });

            // Add interval (in months or days based on isMonthly flag)
            if (updatedContract.isMonthly) {
                currentDate.setMonth(currentDate.getMonth() + updatedContract.interval);
            } else {
                currentDate.setDate(currentDate.getDate() + updatedContract.interval);
            }
        }

        if (payments.length > 0) {
            await Payment.insertMany(payments);
        }
    } else if (updateData.fee !== undefined || updateData.interval !== undefined || updateData.purpose !== undefined || updateData.inflationRate !== undefined || updateData.extras !== undefined) {
        // If fee, interval, purpose, inflation rate, or extras changed, we need to recalculate all unpaid payments
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Get all future unpaid payments
        const futurePayments = await Payment.find({
            contract: req.params.contractId,
            'due.date': { $gte: today },
            actual: { $exists: false }
        }).sort({ 'due.date': 1 });

        // Update each payment individually with recalculated fee
        for (const payment of futurePayments) {
            const adjustedFee = calculateFeeWithInflation(
                updatedContract.fee,
                updatedContract.inflationRate || 0,
                updatedContract.start,
                payment.due.date
            );

            await Payment.updateOne(
                { _id: payment._id },
                {
                    $set: {
                        'due.amount': adjustedFee,
                        purpose: updatedContract.purpose,
                        extras: updatedContract.extras || []
                    }
                }
            );
        }
    }

    res.status(200).json({
        status: 'success',
        data: null,
    });
});

contractsRouter.delete('/:contractId', async (req, res) => {
    const contractDeletion = await Contract.deleteOne({
        _id: req.params.contractId,
    });
    
    res.status(200).json({
        status: 'success',
        data: null,
    });
});

contractsRouter.get('/:contractId/payments', async (req, res) => {
    const payments = await Payment.aggregate([
        { $match: {
            contract: { $eq: new Types.ObjectId(req.params.contractId), },
        }},
        { $project: {
            contract: 1,
            due: 1,
            actual: 1,
            purpose: 1,
            extras: 1,
            note: 1,
            order: 1,
        }},
    ]);

    res.status(200).json({
        status: 'success',
        message: `Fetched ${payments.length} payment(s)`,
        data: { payments, },
    });
});

contractsRouter.post('/:contractId/payments', async (req, res) => {
    const paymentsAttributes = req.body instanceof Array ? req.body : [req.body];
    
    // Convert date strings to Date objects and handle 'paid' alias
    for (const paymentAttributes of paymentsAttributes) {
        paymentAttributes.contract = req.params.contractId;
        
        if (paymentAttributes.due?.date) {
            paymentAttributes.due.date = new Date(paymentAttributes.due.date);
        }
        
        if (paymentAttributes.actual?.date) {
            paymentAttributes.actual.date = new Date(paymentAttributes.actual.date);
        }
        
        // Support 'paid' alias for 'actual'
        if (paymentAttributes.paid) {
            paymentAttributes.actual = paymentAttributes.paid;
            if (paymentAttributes.actual.date) {
                paymentAttributes.actual.date = new Date(paymentAttributes.actual.date);
            }
            delete paymentAttributes.paid;
        }
    }

    const paymentsInsertions = await Payment.insertMany(paymentsAttributes, {
        rawResult: true,
    });

    res.status(200).json({
        status: 'success',
        message: `Created ${paymentsInsertions.insertedCount} payment(s)`,
        data: { payments: Object.values(paymentsInsertions.insertedIds), },
    });
});

// Revise endpoint - audits and fixes all contract payments
contractsRouter.post('/revise', async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Get all contracts
        const contracts = await Contract.find({});
        
        const summary = {
            contractsProcessed: 0,
            paymentsAdded: 0,
            paymentsUpdated: 0,
            paymentsDeleted: 0,
            paidPaymentsPreserved: 0,
            errors: []
        };

        // Batch operations arrays
        const paymentsToAdd = [];
        const paymentsToDelete = [];

        for (const contract of contracts) {
            try {
                summary.contractsProcessed++;

                // Get all existing payments for this contract
                const existingPayments = await Payment.find({ 
                    contract: contract._id 
                }).lean();

                // Build the expected payment schedule
                const expectedPayments = [];
                let currentDate = new Date(contract.start);
                currentDate.setHours(0, 0, 0, 0);
                
                const endDate = new Date(contract.end);
                endDate.setHours(0, 0, 0, 0);

                while (currentDate <= endDate) {
                    // Calculate fee with inflation based on years from contract start
                    const adjustedFee = calculateFeeWithInflation(
                        contract.fee,
                        contract.inflationRate || 0,
                        contract.start,
                        currentDate
                    );
                    
                    expectedPayments.push({
                        date: new Date(currentDate),
                        amount: adjustedFee,
                        purpose: contract.purpose,
                        extras: contract.extras || []
                    });
                    
                    // Add interval (in months or days based on isMonthly flag)
                    if (contract.isMonthly) {
                        currentDate.setMonth(currentDate.getMonth() + contract.interval);
                    } else {
                        currentDate.setDate(currentDate.getDate() + contract.interval);
                    }
                }

                // Create a map of existing PAID payments by due date (to preserve them)
                const paidPaymentsMap = new Map();
                const unpaidPaymentIds = [];
                
                existingPayments.forEach(payment => {
                    if (payment.actual) {
                        // Payment is paid - preserve it
                        const dateKey = new Date(payment.due.date).toISOString().split('T')[0];
                        paidPaymentsMap.set(dateKey, payment);
                        summary.paidPaymentsPreserved++;
                    } else {
                        // Payment is unpaid - mark for deletion
                        unpaidPaymentIds.push(payment._id);
                    }
                });

                // Delete all unpaid payments
                if (unpaidPaymentIds.length > 0) {
                    paymentsToDelete.push(...unpaidPaymentIds);
                    summary.paymentsDeleted += unpaidPaymentIds.length;
                }

                // Get the start of current month
                const currentMonthStart = new Date(today);
                currentMonthStart.setDate(1);
                currentMonthStart.setHours(0, 0, 0, 0);

                // Add all expected payments that don't exist as paid
                for (const expectedPayment of expectedPayments) {
                    const dateKey = expectedPayment.date.toISOString().split('T')[0];
                    const paidPayment = paidPaymentsMap.get(dateKey);

                    if (!paidPayment) {
                        // Only create payment if it's in current month or future
                        if (expectedPayment.date >= currentMonthStart) {
                            paymentsToAdd.push({
                                contract: contract._id,
                                due: {
                                    date: expectedPayment.date,
                                    amount: expectedPayment.amount
                                },
                                purpose: expectedPayment.purpose,
                                extras: expectedPayment.extras || []
                            });
                            summary.paymentsAdded++;
                        }
                    }
                }

            } catch (error) {
                summary.errors.push({
                    contractId: contract._id,
                    error: error.message
                });
            }
        }

        // Execute bulk operations
        if (paymentsToDelete.length > 0) {
            await Payment.deleteMany({ _id: { $in: paymentsToDelete } });
        }

        if (paymentsToAdd.length > 0) {
            await Payment.insertMany(paymentsToAdd);
        }

        res.status(200).json({
            status: 'success',
            message: 'Contract payments revised successfully',
            data: { summary }
        });

    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: 'Failed to revise contracts',
            data: { error: error.message }
        });
    }
});

export default contractsRouter;
