import { Router } from 'express';
import { Types } from 'mongoose';

import { 
    Contract,
    Payment,
} from '../models/index.js';
import { Schedule } from '../controllers/contracts.js';

const contractsRouter = Router();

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

// Refactored (19/11)
contractsRouter.patch('/:contractId', async (req, res) => {
    req.body ??= {};

    const contractUpdated = await Contract.findOneAndUpdate({
        _id: { $eq: new Types.ObjectId(req.params.contractId), },
    }, {
        $set: req.body,
    }, {
        new: true,
    });

    const present = new Date();
    present.setUTCHours(contractUpdated.start.getUTCHours(), contractUpdated.start.getUTCMinutes(), contractUpdated.start.getUTCSeconds(), contractUpdated.start.getUTCMilliseconds());

    // Check if update was successful
    
    if (['start', 'end', 'interval', 'isMonthly'].some(attribute => attribute in req.body)) {
        const paymentsDeletion = await Payment.deleteMany({
            contract: { $eq: new Types.ObjectId(req.params.contractId), },
            actual: { $exists: false, },
            'due.date': { $gte: present, },
        });

        const stayingPayments = await Payment.find({
            contract: { $eq: new Types.ObjectId(req.params.contractId), },
        }, {}, {
            lean: true,
            sort: { 'due.date': 1, },
        });

        const schedule = new Schedule(contractUpdated);
        let lower = Infinity, upper = -Infinity;
        if (stayingPayments.length) {
            lower = schedule.date_to_slot(stayingPayments[0].due.date);
            upper = schedule.date_to_slot(stayingPayments.at(-1).due.date);
        }

        const paymentsAttributes = [];
        for (let slot = 0; slot <= schedule.tail; slot++) if (slot < lower || slot > upper) {
            console.log(lower, upper)

            const date = schedule.slot_to_date(slot);
            const base = contractUpdated.fee * (1 + contractUpdated.inflationRate / 100) ** Math.floor(slot / 12);
            const amount = base + Math.floor(base * contractUpdated.tax / 100);
            
            paymentsAttributes.push({
                contract: req.params.contractId,
                due: { date, amount },
                extras: contractUpdated.extras,
                order: { date }
            });
        }

        if (paymentsAttributes.length) {
            const paymentsInsertions = await Payment.insertMany(paymentsAttributes);
        }
        
    } else if (['fee', 'inflationRate', 'tax', 'extras'].some(attribute => attribute in req.body)) {
        const paymentsUpdate = await Payment.aggregate([
            { $match: {
                contract: { $eq: new Types.ObjectId(req.params.contractId), }, 
            }},
            { $setWindowFields: {
                sortBy: { 'due.date': 1 },
                output: { slot: { $documentNumber: {} } },
            }},
            { $match: {
                'due.date': { $gte: present },
                actual: { $exists: false, },
            }},
            { $set: {
                'due.amount': { $let: {
                    vars: { base: { $multiply: [contractUpdated.fee, { $pow: [1 + contractUpdated.inflationRate / 100, { $floor: { $divide: [{ $subtract: ['$slot', 1] }, 12] } }] }] } },
                    in: { $add: ['$$base', { $floor: { $multiply: ['$$base', contractUpdated.tax / 100] } }] },
                } },
                'extras': contractUpdated.extras,
            }},
            { $merge: {
                into: 'payments',
                on: '_id',
                whenMatched: 'replace',
            }},
        ]);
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

export default contractsRouter;
