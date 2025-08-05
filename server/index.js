if (process.env.NODE_ENV !== 'production') await import('dotenv/config');
import mongoose from 'mongoose';
import mongooseLeanVirtuals from 'mongoose-lean-virtuals';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import { compare } from 'bcrypt';

import {
    authenticate,
} from './middleware/index.js';

import {
    contractsRouter,
    ordersRouter,
    paymentsRouter,
    propertiesRouter,
    unitsRouter,
    usersRouter,
} from './routes/index.js';

import {
    User,
} from './models/index.js';


//- Mongoose Plugins
mongoose.plugin(mongooseLeanVirtuals);

//- Mongoose Connection
const MONGO_URI = process.env.MONGO_URI ?? 'mongodb://localhost:27017/';
const MONGO_USERNAME = process.env.MONGO_USERNAME ?? 'admin';
const MONGO_PASSWORD = process.env.MONGO_PASSWORD ?? 'admin';

mongoose.connect(MONGO_URI, {
        dbName: 'moratab',
        auth: { username: MONGO_USERNAME, password: MONGO_PASSWORD }
}).then(() => {
    console.log(`MongoDB Connected on Port ${ mongoose.connection.port }`);
}).catch((error) => {
    console.error(error.message);
});

//- Express Application
const app = express();
app.use(express.json());
app.use(cors());
app.use(cookieParser());

//- Express Endpoints
const JWT_SECRET = process.env.SECRET ?? 'moratab';
const JWT_AGE = +process.env.JWT_AGE ?? 30; // (!) Days

app.post('/authentication', async (req, res) => {
    const { username, password } = req.body;

    const user = await User.findOne({ username }, { password: true }, { lean: true });
    if (!user) {
        res.status(401).json({
            status: 'fail',
            data: { username: "Invalid username" }
        }); return;
    }

    if (!await compare(password, user.password)) {
        res.status(401).json({
            status: 'fail',
            data: { password: "Invalid password" }
        }); return;
    } delete user.password;
    
    res.status(200).json({
        status: 'success',
        data: {
            jwt: {
                token: jwt.sign(user, JWT_SECRET, {
                    expiresIn: JWT_AGE * 24 * 60 * 60, // (!) Seconds
                }),
                options: {
                    expires: JWT_AGE,
                    priority: 'high',
                    secure: true, // (!) SSL required, localhost exempt
                    // httpOnly: true,
                    sameSite: 'strict',
                }
            }
        }
    });
});

app.delete('/authentication', (req, res) => {
    res.clearCookie('jwt');
    res.status(200).json({
        status: 'success',
        data: null
    });
});



//- Express Routes
app.use(authenticate);
app.use('/contracts', contractsRouter);
app.use('/orders', ordersRouter);
app.use('/payments', paymentsRouter);
app.use('/properties', propertiesRouter);
app.use('/units', unitsRouter);
app.use('/users', usersRouter);

//- Global Error Handler
app.use((error, req, res, next) => {
    switch (error.name) {
    case 'CastError':
        res.status(400).json({
            status: 'fail',
            data: { [error.path]: error.message }
        });
        break;
    case 'ValidationError':
        res.status(400).json({
            status: 'fail',
            data: Object.fromEntries(Object.entries(error.errors).map(([path, error]) => [path, error.message]))
        });
        break;
    default:
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }

    console.error(error.message);
});


//- Express Listener
const PORT = process.env.PORT ?? 3030;

const listen = app.listen(PORT, () => {
    console.log(`Express Application Listening on Port ${ listen.address().port }`);
});
