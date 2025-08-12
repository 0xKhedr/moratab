import { Router } from 'express';
import { startSession } from 'mongoose';

import {
    Order,
    Payment,
} from '../models/index.js';

const router = Router();

router.get('/', async (req, res) => {
    // const present = new Date();
    // present.setHours(0, 0, 0, 0);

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
                                    // pipeline: [
                                    //     { $lookup: {
                                    //         from: 'users',
                                    //         localField: 'user',
                                    //         foreignField: '_id',
                                    //         as: 'user',
                                    //     }},
                                    //     { $set: {
                                    //         user: 'user.0',
                                    //     },
                                    //     }
                                    // ],
                                    as: 'property',
                                }},
                                { $set: {
                                    property: { $arrayElemAt: ['$property', 0] },
                                }},
                            ],
                            as: 'unit',
                        }},
                        // { $lookup: {
                        //     from: 'clients',
                        //     localField: 'client',
                        //     foreignField: '_id',
                        //     as: 'client',
                        // }},
                        { $set: {
                            unit: { $arrayElemAt: ['$unit', 0] },
                            // client: { $arrayElemAt: ['$client', 0] },
                        }},
                    ],
                    as: 'contract',
                }},
                { $set: {
                    contract: { $arrayElemAt: ['$contract', 0] },
                }},
            ],
            as: 'payment',
        }},
        { $set: {
            payment: { $arrayElemAt: ['$payment', 0] },
        }},
        // { $group: {
        //     _id: {
        //         $switch: {
        //             branches: [
        //                 { case: { $lt: ['$date', present] }, then: 'overdue' },
        //                 { case: { $eq: ['$date', present] }, then: 'due' },
        //             ],
        //             default: 'upcoming'
        //         },
        //     },
        //     orders: { $push: '$$ROOT' },
        // }},
    ]);

    res.status(200).json({
        status: 'success',
        data: {
            orders
        }
    });
});

router.post('/poll', async (req, res) => {
    const future = new Date();
    future.setHours(24 * (future.getDate() + 3), 0, 0, 0);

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

router.post('/:orderId/pay', async (req, res) => {
    // const session = await startSession();
    // session.startTransaction();
    // (!) $merge, unfortunately, doesn't work inside transactions
    
    // const order = await Order.findOne({
    //     _id: req.params.orderId,
    // }, {
    //     // session,
    // });
    
    // const paymentUpdate = await Payment.updateOne({
    //     _id: order.payment,
    // }, {
    //     $set: {
    //         paid: req.body,
    //     },
    // },
    // {
    //     // session,
    // });

    // session.commitTransaction();
    res.status(500).json({
        status: 'success',
        data: null
    });
});

// router.post('/pay', async (req, res) => {
//     const { fulfillmentAttributes = 
// });

router.post('/refresh', async (req, res) => {
    const future = new Date();
    future.setHours(4 * 24, 0, 0, 0);
    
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