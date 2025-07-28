import { Router } from 'express';
import { hash } from 'bcrypt';

import { 
    User,
} from '../models/index.js';

const usersRouter = Router();

usersRouter.post('/', async (req, res) => {
    const {
        username,
        password,
        name,
        email,
        phone,
    } = req.body;

    const user = await User.insertOne({
        username,
        password: await hash(password, 10),
        name,
        email,
        phone,
    });

    res.status(200).json({
        status: 'success',
        data: {
            userId: user._id,    
        }
    });
});

export default usersRouter;
