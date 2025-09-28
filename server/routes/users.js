import { Router } from 'express';
import { Types } from 'mongoose';
import { hash } from 'bcrypt';

import { 
    User,
    Property,
} from '../models/index.js';

const usersRouter = Router();

usersRouter.get('/', async (req, res) => {
    const users = await User.find({}, {}, {
        lean: true,
    });

    res.status(200).json({
        status: 'success',
        message: `Fetched ${users.length} user(s)`,
        data: { users, },
    });
})

usersRouter.post('/', async (req, res) => {
    const usersAttributes = req.body instanceof Array ? req.body : [req.body];
    for (const userAttributes of usersAttributes) {
        userAttributes.password = await hash(userAttributes.password, 10);
        if (userAttributes.name == undefined) userAttributes.name = userAttributes.username;
    }

    const usersInsertions = await User.insertMany(usersAttributes, {
        rawResult: true,
    });

    res.status(200).json({
        status: 'success',
        message: `Created ${usersInsertions.insertedCount} user(s)`,
        data: { users: Object.values(usersInsertions.insertedIds), },
    });
});

usersRouter.get('/:userId', async (req, res) => {
    const user = await User.findOne({
        _id: req.params.userId,
    }, {}, {
        lean: true,
    });

    res.status(200).json({
        status: 'success',
        data: { user, },
    });
});

usersRouter.patch('/:userId', async (req, res) => {
    const userUpdate = await User.updateOne({
        _id: req.params.userId,
    }, {
        $set: req.body,
    });

    res.status(200).json({
        status: 'success',
        data: null,
    });
});

usersRouter.delete('/:userId', async (req, res) => {
    const userDeletion = await User.deleteOne({
        _id: req.params.userId,
    });
    
    res.status(200).json({
        status: 'success',
        data: null,
    });
});

usersRouter.get('/:userId/properties', async (req, res) => {
    const present = new Date();
    present.setHours(0, 0, 0, 0);

    const properties = await Property.aggregate([
        { $match: {
            // user: { $eq: new Types.ObjectId(req.params.userId), }, // (!) Revert
        }},
        { $lookup: {
            from: 'units',
            localField: '_id',
            foreignField: 'property',
            pipeline: [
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
                            income: { $divide: ['$fee', '$interval'], },
                        }},
                    ],
                    as: 'contracts',
                }},
                { $project: {
                    _id: false,
                    'contract.count': { $size: '$contracts', },
                    'contract.income': { $sum: '$contracts.income', }, 
                }},
                { $set: { // (!) Obsessive Compulsive Disorder
                    contracts: '$contract',
                }},
            ],
            as: 'units',
        }},
        { $set: {
            'unit.count': { $size: '$units', },
            'unit.contracts.count': { $sum: '$units.contracts.count', },
            'unit.contracts.income': { $sum: '$units.contracts.income', },
        }},
        { $set: { // (!) Obsessive Compulsive Disorder
            units: '$unit',
        }},
        { $unset: 'unit', },
    ]);

    res.status(200).json({
        status: 'success',
        message: `Fetched ${properties.length} property(ies)`,
        data: { properties, },
    });
});

usersRouter.post('/:userId/properties', async (req, res) => {
    const propertiesAttributes = req.body instanceof Array ? req.body : [req.body];
    for (const propertyAttributes of propertiesAttributes) {
        // propertyAttributes.user = req.params.userId; // (!) Revert
    }

    const propertiesInsertions = await Property.insertMany(propertiesAttributes, {
        rawResult: true,
    });

    res.status(200).json({
        status: 'success',
        message: `Created ${propertiesInsertions.insertedCount} property(ies)`,
        data: { properties: Object.values(propertiesInsertions.insertedIds), },
    });
});

export default usersRouter;
