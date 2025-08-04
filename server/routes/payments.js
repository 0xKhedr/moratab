import { Router } from 'express';

import {
    Payment
} from '../models/index.js';

const paymentsRouter = Router();

paymentsRouter.get('/orders', async (req, res) => {
    const present = new Date();
    present.setHours(0, 0, 0, 0);
    const future = new Date();
    future.setDate(future.getDate() + req.user.config.forecast);
    future.setHours(0, 0, 0, 0);

    const payments = await Payment.find({
        'actual.date': { $lte: future },
        'actual.amount': { $exists: false },
    }, {
        due: false,
        'actual.amount': false,
        'actual.method': false,
        'actual.proof': false,
    }, {
        lean: true,
        populate: {
            path: 'contract',
            select: { _id: true },
            populate: [
                {
                    path: 'client',
                    select: { name: true, }
                },
                {
                    path: 'unit',
                    select: { name: true, },
                    populate: {
                        path: 'property',
                        select: { name: true, },
                    },
                },
            ],
        },
    });

    const orders = { due: [], upcoming: [], overdue: [] };
    for (const payment of payments) (payment.paid.date === present ? orders.due : payment.paid.date > present ? orders.upcoming : orders.overdue).push(payment);
    res.status(200).json({
        status: 'success',
        data: {
            orders
        }
    });
});

// Get payment by ID
paymentsRouter.get('/:id', async (req, res) => {
    const payment = await Payment.findById(req.params.id);
    if (!payment) return res.status(404).json({ message: 'Not found' });
    res.json(payment);
});

// Create payment
paymentsRouter.post('/', async (req, res) => {
    try {
        const payment = new Payment(req.body);
        await payment.save();
        res.status(201).json(payment);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Update payment
paymentsRouter.put('/:id', async (req, res) => {
    try {
        const payment = await Payment.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!payment) return res.status(404).json({ message: 'Not found' });
        res.json(payment);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Delete payment
paymentsRouter.delete('/:id', async (req, res) => {
    const payment = await Payment.findByIdAndDelete(req.params.id);
    if (!payment) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
});

// Mark payment as paid
paymentsRouter.patch('/:id/paid', async (req, res) => {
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

export default paymentsRouter;