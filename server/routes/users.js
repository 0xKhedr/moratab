import { Router } from 'express';
import { Types } from 'mongoose';
import { hash, compare } from 'bcrypt';
import jwt from 'jsonwebtoken';

import { 
    User,
    Property,
} from '../models/index.js';

const usersRouter = Router();
const JWT_SECRET = process.env.JWT_SECRET ?? 'moratab';

// Login endpoint
usersRouter.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        // Find user and include password field
        const user = await User.findOne({ username }).select('+password');
        
        if (!user) {
            return res.status(401).json({
                status: 'fail',
                message: 'اسم المستخدم أو كلمة المرور غير صحيحة',
                data: null,
            });
        }

        // Check if user is revoked
        if (user.authority === 0) {
            return res.status(403).json({
                status: 'fail',
                message: 'تم إلغاء تفعيل هذا الحساب',
                data: null,
            });
        }

        // Verify password
        const isPasswordValid = await compare(password, user.password);
        
        if (!isPasswordValid) {
            return res.status(401).json({
                status: 'fail',
                message: 'اسم المستخدم أو كلمة المرور غير صحيحة',
                data: null,
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            { 
                id: user._id, 
                username: user.username,
                authority: user.authority,
            },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(200).json({
            status: 'success',
            message: 'تم تسجيل الدخول بنجاح',
            data: { 
                token,
                user: {
                    id: user._id,
                    username: user.username,
                    name: user.name,
                    email: user.email,
                    phone: user.phone,
                    authority: user.authority,
                },
            },
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: 'حدث خطأ في الخادم',
            data: null,
        });
    }
});

// Signup endpoint
usersRouter.post('/signup', async (req, res) => {
    try {
        const { username, password, name, email, phone } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ username });
        
        if (existingUser) {
            return res.status(409).json({
                status: 'fail',
                message: 'اسم المستخدم مستخدم بالفعل',
                data: null,
            });
        }

        // Hash password
        const hashedPassword = await hash(password, 10);

        // Create new user
        const newUser = await User.create({
            username,
            password: hashedPassword,
            name: name || username,
            email: email || undefined,
            phone: phone || undefined,
            authority: 1, // Default user
        });

        // Generate JWT token
        const token = jwt.sign(
            { 
                id: newUser._id, 
                username: newUser.username,
                authority: newUser.authority,
            },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(201).json({
            status: 'success',
            message: 'تم إنشاء الحساب بنجاح',
            data: { 
                token,
                user: {
                    id: newUser._id,
                    username: newUser.username,
                    name: newUser.name,
                    email: newUser.email,
                    phone: newUser.phone,
                    authority: newUser.authority,
                },
            },
        });
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                status: 'fail',
                message: 'البيانات المدخلة غير صحيحة',
                data: error.errors,
            });
        }

        res.status(500).json({
            status: 'error',
            message: 'حدث خطأ في الخادم',
            data: null,
        });
    }
});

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
