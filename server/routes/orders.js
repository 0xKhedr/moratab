import { Router } from 'express';

import {
    Order,
    Payment,
} from '../models/index.js';

const ordersRouter = Router();

ordersRouter.get('/', async (req, res) => {
    
});

ordersRouter.post('/poll', async (req, res) => {
    const future = new Date();
    future.setDate(future.getDate() + req.user.config.forecast);
    future.setHours(0, 0, 0, 0);

    const ordersInsertions = await Order.insertMany(await Payment.find({
        'due.date': { $eq: future },
        'actual': { $exists: false },
    }, {}, {
        lean: true,
    }), {
        rawResult: true,
    });
    const orders = [];
    for (const _id of Object.values(ordersInsertions.insertedIds)) orders.push({ _id });
    
    res.status(200).json({
        status: 'success',
        message: `Created ${ordersInsertions.insertedCount} orders`,
        data: {
            orders
        }
    });
});

// Get order by ID
ordersRouter.get('/:id', async (req, res) => {
    try {
        const order = await Order.findById(req.params.id).populate({
            path: 'payment',
            populate: {
                path: 'contract',
                populate: {
                    path: 'unit',
                    populate: {
                        path: 'property'
                    }
                }
            }
        });
        if (!order) return res.status(404).json({ message: 'Order not found' });
        res.json(order);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Create order
ordersRouter.post('/', async (req, res) => {
    try {
        const order = new Order(req.body);
        await order.save();
        res.status(201).json(order);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

export default ordersRouter;