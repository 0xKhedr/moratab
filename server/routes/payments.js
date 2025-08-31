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
