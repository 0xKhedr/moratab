import { Router } from 'express';
import { hash } from 'bcrypt';

import { 
    User,
} from '../models/index.js';

const usersRouter = Router();

usersRouter.post('/', async (req, res) => {
    const usersAttributes = req.body instanceof Array ? req.body : [req.body];
    for (const userAttributes of usersAttributes) {
        userAttributes.password = await hash(userAttributes.password, 10);
        if (userAttributes.name === undefined) userAttributes.name = userAttributes.username;
    }

    const usersInsertions = await User.insertMany(usersAttributes, {
        rawResult: true,
    });
    const users = [];
    for (const _id of usersInsertions.insertedIds) users.push({ _id });

    res.status(200).json({
        status: 'success',
        message: `Created ${usersInsertions.insertedCount} user(s)`,
        data: {
            users
        }
    });
});

export default usersRouter;
