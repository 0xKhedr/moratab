import express from 'express';
import { User } from '../models/index.js';
import { hash } from 'bcrypt';

const usersRouter = express.Router();

// Create user (signup)
usersRouter.post('/', async (req, res) => {
    try {
        const { username, password, name, mail, phone } = req.body;
        if (!username || !password || !name || !phone) {
            return res.status(400).json({ status: 'fail', message: 'Missing required fields' });
        }
        const hashedPassword = await hash(password, 10);
        const user = new User({
            username,
            password: hashedPassword,
            name,
            email: mail,
            phone,
        });
        await user.save();
        res.status(201).json({ status: 'success', data: { id: user._id } });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ status: 'fail', message: 'Username already exists' });
        }
        res.status(500).json({ status: 'error', message: err.message });
    }
});

export default usersRouter; 