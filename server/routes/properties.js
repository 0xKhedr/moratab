import { Router } from 'express';
import { Types } from 'mongoose';

import {
    Property,
    Unit,
} from '../models/index.js';

const propertiesRouter = Router();

propertiesRouter.get('/', async (req, res) => {
    const properties = await Property.find({}, {}, {
        lean: true,
    });

    res.status(200).json({
        status: 'success',
        message: `Fetched ${properties.length} property(ies)`,
        data: { properties, },
    });
});

propertiesRouter.get('/:propertyId', async (req, res) => {
    const property = (await Property.aggregate([
        { $match: {
            _id: { $eq: new Types.ObjectId(req.params.propertyId), },
        }},
        { $lookup: {
            from: 'users',
            localField: 'user',
            foreignField: '_id',
            pipeline: [
                { $project: {
                    name: true,
                }},
            ],
            as: 'user',
        }},
        { $set: {
            user: { $arrayElemAt: ['$user', 0], },
        }},
    ]))[0] ?? null;

    res.status(200).json({
        status: 'success',
        data: { property, },
    });
});

propertiesRouter.patch('/:propertyId', async (req, res) => {
    const property = await Property.findByIdAndUpdate(req.params.propertyId, {
        $set: req.body,
    }, {
        new: true,
        runValidators: true,
    });

    res.status(200).json({
        status: 'success',
        data: { property, },
    });
});

propertiesRouter.delete('/:propertyId', async (req, res) => {
    const propertyDeletion = await Property.deleteOne({
        _id: req.params.propertyId,
    });
    
    res.status(200).json({
        status: 'success',
        data: null,
    });
});

propertiesRouter.get('/:propertyId/units', async (req, res) => {
    const present = new Date();
    present.setHours(0, 0, 0, 0);

     const units = await Unit.aggregate([
        { $match: {
            property: { $eq: new Types.ObjectId(req.params.propertyId), },
        }},
        { $lookup: {
            from: 'contracts',
            localField: '_id',
            foreignField: 'unit',
            pipeline: [
                { $match: {
                    end: { $gte: present, },
                }},
                { $project: {
                    _id: 0,
                    baseIncome: { $divide: ['$fee', '$interval'] },
                    extrasTotal: {
                        $sum: {
                            $map: {
                                input: { $ifNull: ['$extras', []] },
                                as: 'extra',
                                in: '$$extra.amount'
                            }
                        }
                    }
                }},
                { $project: {
                    income: { $add: ['$baseIncome', '$extrasTotal'] }
                }},
            ],
            as: 'contracts',
        }},
        { $set: {
            'contract.count': { $size: '$contracts', },
            'contract.income': { $sum: '$contracts.income', }, 
        }},
        { $set: { // (!) Obsessive Compulsive Disorder
            contracts: '$contract',
        }},
        { $unset: 'contract', },
    ]);

    res.status(200).json({
        status: 'success',
        message: `Fetched ${units.length} unit(s)`,
        data: { units, },
    });
});

propertiesRouter.post('/:propertyId/units', async (req, res) => {
    const unitsAttributes = req.body instanceof Array ? req.body : [req.body];
    for (const unitAttributes of unitsAttributes) {
        unitAttributes.property = req.params.propertyId;
    }

    const unitsInsertions = await Unit.insertMany(unitsAttributes, {
        rawResult: true,
    });

    res.status(200).json({
        status: 'success',
        message: `Created ${unitsInsertions.insertedCount} unit(s)`,
        data: { units: Object.values(unitsInsertions.insertedIds), },
    });
});

export default propertiesRouter;
