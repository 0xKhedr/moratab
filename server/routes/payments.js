import { Router } from 'express';
import { Types } from 'mongoose';

import {
    Payment,
} from '../models/index.js';

const paymentsRouter = Router();

paymentsRouter.get('/', async (req, res) => {
    const payments = await Payment.find({}, {}, {
        lean: true,
    });

    res.status(200).json({
        status: 'success',
        message: `Fetched ${payments.length} payment(s)`,
        data: { payments, },
    });
});

paymentsRouter.get('/orders', async (req, res) => {
    const future = new Date();
    future.setHours(24 * 7, 0, 0, 0);

    const payments = await Payment.aggregate([
        { $match: {
            paid: { $exists: false, }, // (!) Rename
            'order.date': { $lte: future, },
        }},
        { $lookup: {
            from: 'contracts',
            localField: 'contract',
            foreignField: '_id',
            pipeline: [
                { $lookup: {
                    from: 'units',
                    localField: 'unit',
                    foreignField: '_id',
                    pipeline: [
                        { $lookup: {
                            from: 'properties',
                            localField: 'property',
                            foreignField: '_id',
                            pipeline: [
                                { $limit: 1, },
                                { $project: {
                                    name: 1,
                                }},
                            ],
                            as: 'property',
                        }},
                        { $limit: 1, },
                        { $project: {
                            name: 1,
                            property: { $arrayElemAt: ['$property', 0], },
                        }},
                    ],
                    as: 'unit',
                }},
                { $lookup: {
                    from: 'clients',
                    localField: 'client',
                    foreignField: '_id',
                    pipeline: [
                        { $limit: 1, },
                        { $project: {
                            name: 1,
                        }},
                    ],
                    as: 'client'
                }},
                { $limit: 1, },
                { $project: {
                    unit: { $arrayElemAt: ['$unit', 0], },
                    client: { $arrayElemAt: ['$client', 0], },
                }},
            ],
            as: 'contract',
        }},
        { $set: {
            contract: { $arrayElemAt: ['$contract', 0], },
        }},
    ]);

    res.status(200).json({
        status: 'success',
        message: `Fetched ${payments.length} payment(s)`,
        data: { payments, },
    });
});

paymentsRouter.get('/:paymentId', async (req, res) => {
    const payment = await Payment.aggregate([
        { $match: {
            _id: { $eq: new Types.ObjectId(req.params.paymentId), },
        }},
    ]);

    res.status(200).json({
        status: 'success',
        data: { payment, },
    });
});

paymentsRouter.patch('/:paymentId', async (req, res) => {
    const paymentUpdate = await Payment.updateOne({
        _id: req.params.paymentId,
    }, {
        $set: req.body,
    });

    res.status(200).json({
        status: 'success',
        data: null,
    });
});

paymentsRouter.delete('/:paymentId', async (req, res) => {
    const paymentDeletion = await Payment.deleteOne({
        _id: req.params.paymentId,
    });

    res.status(200).json({
        status: 'success',
        data: null,
    });
});

export default paymentsRouter;
