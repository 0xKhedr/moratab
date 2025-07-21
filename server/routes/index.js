import express from 'express';
import usersRouter from './users.js';
import propertyRouter from './property.js';
import unitRouter from './unit.js';
import contractRouter from './contract.js';
import paymentRouter from './payment.js';

const router = express.Router();

router.use('/users', usersRouter);
router.use('/properties', propertyRouter);
router.use('/units', unitRouter);
router.use('/contracts', contractRouter);
router.use('/payments', paymentRouter);

export default router;
