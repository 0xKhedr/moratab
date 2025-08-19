import { Router } from 'express';

import {
    Payment,
    Order
} from '../models/index.js';

const router = Router();

router.get('/month', async (req, res) => {
    const start = new Date();
    start.setHours(-24 * start.getDate(), 0, 0, 0);

    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);

    const payments = await Payment.aggregate([
        { $match: {
            'due.date': { $gte: start, $lte: end, },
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
                                { $match: {
                                    purpose: { $eq: 'طبي', },
                                }},
                                { $project: {
                                    name: 1,
                                }},
                            ],
                            as: 'property',
                        }},
                        { $limit: 1, },
                        { $project: {
                            'position.number': 1,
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
        { $match: {
            'contract.unit.property': { $exists: true, },
        }},
    ]);

    res.status(200).json({
        status: 'success',
        message: `Fetched ${payments.length} payments`,
        data: { payments, },
    });
});

router.post('/:paymentId/pay', async (req, res) => {
    await Payment.updateOne({ _id: req.params.paymentId }, { $set: { paid: req.body} });
    await Order.deleteOne({ payment: req.params.paymentId });

    res.status(200).json({
        status: 'success',
        data: null,
    });
});

router.post('/:paymentId/cancel', async (req, res) => {
    await Payment.updateOne({ _id: req.params.paymentId }, { $unset: { paid: ""} });

    res.status(200).json({
        status: 'success',
        data: null,
    });
});

// Get all payments
router.get('/', async (req, res) => {
    const payments = await Payment.find();
    res.json(payments);
});

// Get payment by ID
router.get('/:id', async (req, res) => {
    const payment = await Payment.findById(req.params.id);
    if (!payment) return res.status(404).json({ message: 'Not found' });
    res.json(payment);
});

// Create payment
router.post('/', async (req, res) => {
    try {
        const payment = new Payment(req.body);
        await payment.save();
        res.status(201).json(payment);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Update payment
router.put('/:id', async (req, res) => {
    try {
        const payment = await Payment.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!payment) return res.status(404).json({ message: 'Not found' });
        res.json(payment);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Delete payment
router.delete('/:id', async (req, res) => {
    const payment = await Payment.findByIdAndDelete(req.params.id);
    if (!payment) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
});

// Mark payment as paid
router.patch('/:id/paid', async (req, res) => {
    try {
        const { date, amount, method } = req.body;
        
        // Find the payment
        const payment = await Payment.findById(req.params.id);
        if (!payment) return res.status(404).json({ message: 'Payment not found' });
        
        // Update the paid information
        payment.paid = {
            date: date || new Date(),
            amount: amount || payment.due.amount,
            method: method || 'نقدي'
        };
        
        // Save the updated payment
        await payment.save();
        
        res.json(payment);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

export default router;