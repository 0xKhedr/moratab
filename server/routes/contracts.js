import { Router } from 'express';
import { Types } from 'mongoose';

import { 
    Contract,
    Payment,
} from '../models/index.js';

const contractsRouter = Router();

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

    // Update related payments starting from today if contract details changed
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get the updated contract
    const updatedContract = await Contract.findById(req.params.contractId);
    
    if (updatedContract && (updateData.fee !== undefined || updateData.interval !== undefined || updateData.purpose !== undefined)) {
        // Update unpaid payments due today or later
        const paymentUpdate = {};
        
        if (updateData.fee !== undefined) {
            paymentUpdate['due.amount'] = updateData.fee;
        }
        
        if (updateData.purpose !== undefined) {
            paymentUpdate.purpose = updateData.purpose;
        }

        await Payment.updateMany(
            {
                contract: req.params.contractId,
                'due.date': { $gte: today },
                actual: { $exists: false }  // Only update unpaid payments
            },
            {
                $set: paymentUpdate
            }
        );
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
