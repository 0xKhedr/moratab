import express from 'express';
import { Order, Payment } from '../models/index.js';

const router = express.Router();

// Get all orders
router.get('/', async (req, res) => {
    try {
        const orders = await Order.find().populate({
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
        res.json(orders);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.post('/poll', async (req, res) => {
    const future = new Date();
    future.setDate(future.getDate() + 3);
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

router.post('/refresh', async (req, res) => {
    const future = new Date();
    future.setDate(future.getDate() + 3);
    future.setHours(0, 0, 0, 0);
    
    const payments = await Payment.aggregate([
        { $match: {
            paid: { $exists: false },
            'due.date': { $lte: future },
        }},
        { $project: {
            _id: false,
            payment: '$_id',
            date: '$due.date',
        }},
        { $out: 
            'orders'
        }
    ]);

    res.status(200).json({
        status: 'success',
        data: payments
    });
});

router.post('/clean', async (req, res) => {
    const orders = await Order.aggregate([
        { $lookup: {
            from: 'payments',
            localField: 'payment',
            foreignField: '_id',
            pipeline: [
                { $match: {
                    paid: { $exists: false },
                }}
            ],
            as: 'payments',
        }},
        { $match: {
            'payments.0': { $exists: true },
        }},
        { $project: {
            _id: true,
        }},
    ]);
    const ordersIds = [];
    for (const { _id } of orders) ordersIds.push(_id);

    const ordersDeletions = await Order.deleteMany({
        _id: { $in: ordersIds },
    });

    res.status(200).json({
        status: 'success',
        message: `Deleted ${ordersDeletions.deletedCount} orders`,
        data: {
            orders,
        }
    })
});

// Get order by ID
router.get('/:id', async (req, res) => {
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
router.post('/', async (req, res) => {
    try {
        const order = new Order(req.body);
        await order.save();
        res.status(201).json(order);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

export default router;