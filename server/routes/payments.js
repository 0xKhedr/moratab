import express from 'express';
import { Payment } from '../models/index.js';

const paymentsRouter = express.Router();

// Get all payments
paymentsRouter.get('/', async (req, res) => {
    const payments = await Payment.find();
    res.json(payments);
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