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
    User,
} from './models/index.js';

import apiRouter from './routes/index.js';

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
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS?.split(' ') ?? ['https://moratab.pages.dev', 'http://localhost:8080', 'https://66.33.22.191:443'];

//- Express Application
const app = express();
app.use(cors());
app.use(express.json());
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
app.use('/api', apiRouter);

//- Express Listener
const PORT = process.env.PORT ?? 3030;

const listen = app.listen(PORT, () => {
    console.log(`Express Application Listening on Port ${ listen.address().port }`);
});
