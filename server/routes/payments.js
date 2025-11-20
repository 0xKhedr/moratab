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

// Get A/R Aging Report by Unit
paymentsRouter.get('/ar-aging', async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const arAging = await Payment.aggregate([
            // Match unpaid payments only
            { $match: {
                actual: { $exists: false },
            }},
            // Lookup contract to get client name and unit
            { $lookup: {
                from: 'contracts',
                localField: 'contract',
                foreignField: '_id',
                pipeline: [
                    { $limit: 1 },
                    { $lookup: {
                        from: 'units',
                        localField: 'unit',
                        foreignField: '_id',
                        pipeline: [
                            { $limit: 1 },
                            { $lookup: {
                                from: 'properties',
                                localField: 'property',
                                foreignField: '_id',
                                pipeline: [
                                    { $limit: 1 },
                                    { $project: {
                                        name: 1,
                                    }},
                                ],
                                as: 'property',
                            }},
                            { $project: {
                                name: 1,
                                position: 1,
                                property: { $arrayElemAt: ['$property', 0] },
                            }},
                        ],
                        as: 'unit',
                    }},
                    { $project: {
                        client: 1,
                        unit: { $arrayElemAt: ['$unit', 0] },
                    }},
                ],
                as: 'contract',
            }},
            { $set: {
                contract: { $arrayElemAt: ['$contract', 0] },
            }},
            // Calculate days overdue
            { $addFields: {
                daysOverdue: {
                    $divide: [
                        { $subtract: [today, '$due.date'] },
                        1000 * 60 * 60 * 24
                    ]
                },
                clientName: '$contract.client',
                unitId: '$contract.unit._id',
                unitName: '$contract.unit.name',
                unitNumber: '$contract.unit.position.number',
                propertyName: '$contract.unit.property.name',
            }},
            // Group by unit and aging buckets
            { $group: {
                _id: {
                    unitId: '$unitId',
                    propertyName: '$propertyName',
                    unitName: '$unitName',
                    unitNumber: '$unitNumber',
                    clientName: '$clientName',
                },
                days1_30: {
                    $sum: {
                        $cond: [
                            { $and: [
                                { $gte: ['$daysOverdue', 0] },
                                { $lte: ['$daysOverdue', 30] }
                            ]},
                            '$due.amount',
                            0
                        ]
                    }
                },
                days31_60: {
                    $sum: {
                        $cond: [
                            { $and: [
                                { $gte: ['$daysOverdue', 31] },
                                { $lte: ['$daysOverdue', 60] }
                            ]},
                            '$due.amount',
                            0
                        ]
                    }
                },
                days61_90: {
                    $sum: {
                        $cond: [
                            { $and: [
                                { $gte: ['$daysOverdue', 61] },
                                { $lte: ['$daysOverdue', 90] }
                            ]},
                            '$due.amount',
                            0
                        ]
                    }
                },
                days90Plus: {
                    $sum: {
                        $cond: [
                            { $gt: ['$daysOverdue', 90] },
                            '$due.amount',
                            0
                        ]
                    }
                },
                total: { $sum: '$due.amount' },
            }},
            // Format output
            { $project: {
                _id: 0,
                propertyName: '$_id.propertyName',
                unitName: '$_id.unitName',
                unitNumber: '$_id.unitNumber',
                clientName: '$_id.clientName',
                days1_30: 1,
                days31_60: 1,
                days61_90: 1,
                days90Plus: 1,
                total: 1,
            }},
            // Sort by property name, then unit
            { $sort: { propertyName: 1, unitNumber: 1, unitName: 1 } },
        ]);

        res.status(200).json({
            status: 'success',
            message: `Fetched A/R Aging for ${arAging.length} unit(s)`,
            data: { arAging },
        });
    } catch (error) {
        console.error('A/R Aging Error:', error);
        res.status(500).json({
            status: 'error',
            message: error.message,
        });
    }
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

// Get scheduled payments (overdue, due, and future up to 3 days)
paymentsRouter.get('/schedule', async (req, res) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const threeDaysFromNow = new Date(today);
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
    threeDaysFromNow.setHours(23, 59, 59, 999);

    const payments = await Payment.aggregate([
        { $match: {
            'due.date': { $lte: threeDaysFromNow },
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
                            position: 1,
                            property: { $arrayElemAt: ['$property', 0], },
                        }},
                    ],
                    as: 'unit',
                }},
                { $limit: 1, },
                { $project: {
                    client: 1,
                    unit: { $arrayElemAt: ['$unit', 0], },
                }},
            ],
            as: 'contract',
        }},
        { $set: {
            contract: { $arrayElemAt: ['$contract', 0], },
        }},
        { $sort: { 'due.date': 1 } },
        { $project: {
            contract: 1,
            due: 1,
            actual: 1,
            purpose: 1,
            extras: 1,
            note: 1,
            order: 1,
        }},
    ]);

    res.status(200).json({
        status: 'success',
        message: `Fetched ${payments.length} scheduled payment(s)`,
        data: { payments, },
    });
});

// Get this month's payments
paymentsRouter.get('/this-month', async (req, res) => {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    startOfMonth.setHours(0, 0, 0, 0);
    
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    endOfMonth.setHours(0, 0, 0, 0);

    // Get purpose filter from query params
    const purposeFilter = req.query.purpose;

    const matchStage = {
        'due.date': { 
            $gte: startOfMonth,
            $lt: endOfMonth, // Changed from $lte to $lt to exclude next month's first day
        },
    };

    const payments = await Payment.aggregate([
        { $match: matchStage },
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
                                    purpose: 1,
                                }},
                            ],
                            as: 'property',
                        }},
                        { $limit: 1, },
                        { $project: {
                            name: 1,
                            position: 1,
                            purpose: 1,
                            property: { $arrayElemAt: ['$property', 0], },
                        }},
                    ],
                    as: 'unit',
                }},
                { $limit: 1, },
                { $project: {
                    client: 1,
                    purpose: 1,
                    unit: { $arrayElemAt: ['$unit', 0], },
                }},
            ],
            as: 'contract',
        }},
        { $set: {
            contract: { $arrayElemAt: ['$contract', 0], },
        }},
        // Filter by purpose if specified and not 'all'
        ...(purposeFilter && purposeFilter !== 'all' ? [
            { $match: {
                $or: [
                    { 'contract.purpose': purposeFilter },
                    { 'contract.unit.purpose': purposeFilter },
                    { 'contract.unit.property.purpose': purposeFilter },
                ],
            }},
        ] : []),
        { $sort: { 'due.date': 1 } },
    ]);

    res.status(200).json({
        status: 'success',
        message: `Fetched ${payments.length} payment(s) for this month`,
        data: { payments, },
    });
});

// Get ALL payments for this month (including paid ones)
paymentsRouter.get('/this-month-all', async (req, res) => {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    startOfMonth.setHours(0, 0, 0, 0);
    
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    endOfMonth.setHours(0, 0, 0, 0);

    // Get purpose filter from query params
    const purposeFilter = req.query.purpose;

    const matchStage = {
        'due.date': { 
            $gte: startOfMonth,
            $lt: endOfMonth,
        },
    };

    const payments = await Payment.aggregate([
        { $match: matchStage },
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
                                    purpose: 1,
                                }},
                            ],
                            as: 'property',
                        }},
                        { $limit: 1, },
                        { $project: {
                            name: 1,
                            position: 1,
                            purpose: 1,
                            property: { $arrayElemAt: ['$property', 0], },
                        }},
                    ],
                    as: 'unit',
                }},
                { $limit: 1, },
                { $project: {
                    client: 1,
                    purpose: 1,
                    unit: { $arrayElemAt: ['$unit', 0], },
                }},
            ],
            as: 'contract',
        }},
        { $set: {
            contract: { $arrayElemAt: ['$contract', 0], },
        }},
        // Filter by purpose if specified and not 'all'
        ...(purposeFilter && purposeFilter !== 'all' ? [
            { $match: {
                $or: [
                    { 'contract.purpose': purposeFilter },
                    { 'contract.unit.purpose': purposeFilter },
                    { 'contract.unit.property.purpose': purposeFilter },
                ],
            }},
        ] : []),
        { $sort: { 'due.date': 1 } },
    ]);

    res.status(200).json({
        status: 'success',
        message: `Fetched ${payments.length} payment(s) for this month (including paid)`,
        data: { payments, },
    });
});

// Get ALL payments for a custom date range (including paid ones)
paymentsRouter.get('/date-range', async (req, res) => {
    const { startDate, endDate, purpose: purposeFilter } = req.query;
    
    // Parse dates
    const startDateTime = new Date(startDate);
    startDateTime.setHours(0, 0, 0, 0);
    
    const endDateTime = new Date(endDate);
    endDateTime.setHours(23, 59, 59, 999);

    const matchStage = {
        'due.date': { 
            $gte: startDateTime,
            $lte: endDateTime,
        },
    };

    const payments = await Payment.aggregate([
        { $match: matchStage },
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
                                    purpose: 1,
                                }},
                            ],
                            as: 'property',
                        }},
                        { $limit: 1, },
                        { $project: {
                            name: 1,
                            position: 1,
                            purpose: 1,
                            property: { $arrayElemAt: ['$property', 0], },
                        }},
                    ],
                    as: 'unit',
                }},
                { $limit: 1, },
                { $project: {
                    client: 1,
                    purpose: 1,
                    unit: { $arrayElemAt: ['$unit', 0], },
                }},
            ],
            as: 'contract',
        }},
        { $set: {
            contract: { $arrayElemAt: ['$contract', 0], },
        }},
        // Filter by purpose if specified and not 'all'
        ...(purposeFilter && purposeFilter !== 'all' ? [
            { $match: {
                $or: [
                    { 'contract.purpose': purposeFilter },
                    { 'contract.unit.purpose': purposeFilter },
                    { 'contract.unit.property.purpose': purposeFilter },
                ],
            }},
        ] : []),
        { $sort: { 'due.date': 1 } },
        { $project: {
            contract: 1,
            due: 1,
            actual: 1,
            purpose: 1,
            extras: 1,
            note: 1,
            order: 1,
        }},
    ]);

    res.status(200).json({
        status: 'success',
        message: `Fetched ${payments.length} payment(s) for date range`,
        data: { payments, },
    });
});

paymentsRouter.get('/last-month-all', async (req, res) => {
    const today = new Date();
    const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    startOfLastMonth.setHours(0, 0, 0, 0);
    
    const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    endOfLastMonth.setHours(0, 0, 0, 0);

    // Get purpose filter from query params
    const purposeFilter = req.query.purpose;

    const matchStage = {
        'due.date': { 
            $gte: startOfLastMonth,
            $lt: endOfLastMonth,
        },
    };

    const payments = await Payment.aggregate([
        { $match: matchStage },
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
                                    purpose: 1,
                                }},
                            ],
                            as: 'property',
                        }},
                        { $limit: 1, },
                        { $project: {
                            name: 1,
                            position: 1,
                            purpose: 1,
                            property: { $arrayElemAt: ['$property', 0], },
                        }},
                    ],
                    as: 'unit',
                }},
                { $limit: 1, },
                { $project: {
                    client: 1,
                    purpose: 1,
                    unit: { $arrayElemAt: ['$unit', 0], },
                }},
            ],
            as: 'contract',
        }},
        { $set: {
            contract: { $arrayElemAt: ['$contract', 0], },
        }},
        // Filter by purpose if specified and not 'all'
        ...(purposeFilter && purposeFilter !== 'all' ? [
            { $match: {
                $or: [
                    { 'contract.purpose': purposeFilter },
                    { 'contract.unit.purpose': purposeFilter },
                    { 'contract.unit.property.purpose': purposeFilter },
                ],
            }},
        ] : []),
        { $sort: { 'due.date': 1 } },
    ]);

    res.status(200).json({
        status: 'success',
        message: `Fetched ${payments.length} payment(s) for last month (including paid)`,
        data: { payments, },
    });
});

// Get ALL payments for this year (including paid ones)
paymentsRouter.get('/this-year-all', async (req, res) => {
    const today = new Date();
    const startOfYear = new Date(today.getFullYear(), 0, 1);
    startOfYear.setHours(0, 0, 0, 0);
    
    const endOfYear = new Date(today.getFullYear() + 1, 0, 1);
    endOfYear.setHours(0, 0, 0, 0);

    // Get purpose filter from query params
    const purposeFilter = req.query.purpose;

    const matchStage = {
        'due.date': { 
            $gte: startOfYear,
            $lt: endOfYear,
        },
    };

    const payments = await Payment.aggregate([
        { $match: matchStage },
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
                                    purpose: 1,
                                }},
                            ],
                            as: 'property',
                        }},
                        { $limit: 1, },
                        { $project: {
                            name: 1,
                            position: 1,
                            purpose: 1,
                            property: { $arrayElemAt: ['$property', 0], },
                        }},
                    ],
                    as: 'unit',
                }},
                { $limit: 1, },
                { $project: {
                    client: 1,
                    purpose: 1,
                    unit: { $arrayElemAt: ['$unit', 0], },
                }},
            ],
            as: 'contract',
        }},
        { $set: {
            contract: { $arrayElemAt: ['$contract', 0], },
        }},
        // Filter by purpose if specified and not 'all'
        ...(purposeFilter && purposeFilter !== 'all' ? [
            { $match: {
                $or: [
                    { 'contract.purpose': purposeFilter },
                    { 'contract.unit.purpose': purposeFilter },
                    { 'contract.unit.property.purpose': purposeFilter },
                ],
            }},
        ] : []),
        { $sort: { 'due.date': 1 } },
    ]);

    res.status(200).json({
        status: 'success',
        message: `Fetched ${payments.length} payment(s) for this year (including paid)`,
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

paymentsRouter.post('/', async (req, res) => {
    // Convert date strings to Date objects if present
    const paymentData = { ...req.body };
    
    if (paymentData.due?.date) {
        paymentData.due.date = new Date(paymentData.due.date);
    }
    
    if (paymentData.actual?.date) {
        paymentData.actual.date = new Date(paymentData.actual.date);
    }
    
    // Support 'paid' alias for 'actual'
    if (paymentData.paid) {
        paymentData.actual = paymentData.paid;
        if (paymentData.actual.date) {
            paymentData.actual.date = new Date(paymentData.actual.date);
        }
        delete paymentData.paid;
    }
    
    const payment = await Payment.create(paymentData);

    res.status(201).json({
        status: 'success',
        message: 'Payment created successfully',
        data: { payment },
    });
});

paymentsRouter.patch('/:paymentId', async (req, res) => {
    // Convert date strings to Date objects if present
    const updateData = { ...req.body };
    
    // Handle $unset separately
    const unsetFields = updateData.$unset;
    delete updateData.$unset;
    
    if (updateData.due?.date) {
        updateData.due.date = new Date(updateData.due.date);
    }
    
    if (updateData.actual?.date) {
        updateData.actual.date = new Date(updateData.actual.date);
    }
    
    // Support 'paid' alias for 'actual'
    if (updateData.paid) {
        updateData.actual = updateData.paid;
        if (updateData.actual.date) {
            updateData.actual.date = new Date(updateData.actual.date);
        }
        delete updateData.paid;
    }
    
    // Build the update query
    const updateQuery = {};
    if (Object.keys(updateData).length > 0) {
        updateQuery.$set = updateData;
    }
    if (unsetFields) {
        updateQuery.$unset = unsetFields;
    }
    
    const paymentUpdate = await Payment.updateOne({
        _id: req.params.paymentId,
    }, updateQuery);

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
