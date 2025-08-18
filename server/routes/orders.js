import { Router } from 'express';

import {
    Order,
    Payment,
} from '../models/index.js';

const router = Router();

router.get('/', async (req, res) => {
    const orders = await Order.aggregate([
        { $lookup: {
            from: 'payments',
            localField: 'payment',
            foreignField: '_id',
            pipeline: [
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
                { $limit: 1, },
                { $set: {
                    contract: { $arrayElemAt: ['$contract', 0], },
                }},
            ],
            as: 'payment',
        }},
        { $set: {
            payment: { $arrayElemAt: ['$payment', 0], },
        }},
    ]);

    res.status(200).json({
        status: 'success',
        message: `Fetched ${orders.length} orders`,
        data: { orders, },
    });
});

router.post('/poll', async (req, res) => {
    const future = new Date();
    future.setHours(24 * 7, 0, 0, 0);

    const ordersInsertions = await Order.insertMany(await Payment.find({
        'due.date': { $eq: future, },
        paid: { $exists: false, },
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
        data: { orders, },
    });
});

router.post('/:orderId/pay', async (req, res) => {
    const order = await Order.findOneAndDelete({
        _id: req.params.orderId,
    }, {
        lean: true,
        projection: { _id: 0, payment: 1, },
    });
    
    const paymentUpdate = await Payment.updateOne({
        _id: order.payment,
    }, {
        $set: {
            paid: req.body,
        },
    });
    // (!) $merge doesn't work inside transactions

    res.status(200).json({
        status: 'success',
        message: `Deleted ${+Boolean(order)} orders, Updated ${paymentUpdate.modifiedCount} payments`,
        data: null,
    });
});

router.post('/refresh', async (req, res) => {
    const future = new Date();
    future.setHours(24 * 7, 0, 0, 0);
    
    await Payment.aggregate([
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
        data: null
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
        data: null,
    });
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