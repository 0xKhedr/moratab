if (process.env.NODE_ENV !== 'production') await import('dotenv/config');
import mongoose from 'mongoose';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import { compare } from 'bcrypt';

import {
    authenticate,
} from './middleware/index.js';

import {
    User,
} from './models/index.js';

import apiRouter from './routes/index.js';

//- MongoDB Connection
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
const FRONTEND_BASE_URL = process.env.FRONTEND_BASE_URL ?? 'http://localhost:8080';

const app = express();
app.use(express.json());
app.use(cors(
    {
        origin: 'https://66.33.22.191:443',
    },
    {
        origin: FRONTEND_BASE_URL,
        credentials: true,
    },
    {
        origin: 'http://localhost:8080',
        credentials: true,
    }
));
app.use(cookieParser());

//- Express Endpoints
const JWT_SECRET = process.env.SECRET ?? 'moratab';
const JWT_AGE = +process.env.JWT_AGE ?? 24 * 60 * 60; // (!) Seconds
console.log(JWT_AGE);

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
    
    const token = jwt.sign(user, JWT_SECRET, {
        expiresIn: JWT_AGE,
    });
    res.cookie('jwt', token, {
        maxAge: JWT_AGE * 1000, // (?) Store or calculate
        secure: true, // (!) SSL required
        sameSite: 'none',
        priority: 'high',
        httpOnly: true,
    });
    res.status(200).json({
        status: 'success',
        token, // Always return the JWT in the response body
        data: null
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
app.use('/api', authenticate, apiRouter);

// Cron jobs will be handled externally

//- Express Listener
const EXPRESS_PORT = process.env.PORT ?? 3030;

const listen = app.listen(EXPRESS_PORT, () => {
    console.log(`Express Application Listening on Port ${ listen.address().port }`);
});
