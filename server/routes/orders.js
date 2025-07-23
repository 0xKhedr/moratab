import express from 'express';
import { Order, Payment } from '../models/index.js';

const ordersRouter = express.Router();

// Get all orders
ordersRouter.get('/', async (req, res) => {
    try {
        const orders = await Order.find().populate({
            path: 'payment',
            populate: {
                path: 'contract',
                populate: {
                    path: 'unit',
                    populate: {
                        path: 'property'
                    }
                }
            }
        });
        res.json(orders);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Poll for payments that need orders
ordersRouter.get('/poll', async (req, res) => {
    try {
        // Calculate the date 3 days from now
        const today = new Date();
        const threeDaysFromNow = new Date(today);
        threeDaysFromNow.setDate(today.getDate() + 3);
        
        // Format dates to match the date format in the database (YYYY-MM-DD)
        const todayFormatted = today.toISOString().split('T')[0];
        const threeDaysFromNowFormatted = threeDaysFromNow.toISOString().split('T')[0];
        
        // Find payments that are due in 3 days and don't have an order yet
        const paymentsNeedingOrders = await Payment.find({
            'due.date': {
                $gte: todayFormatted,
                $lte: threeDaysFromNowFormatted
            },
            'paid.date': { $exists: false } // Only include unpaid payments
        }).populate({
            path: 'contract',
            populate: {
                path: 'unit',
                populate: {
                    path: 'property'
                }
            }
        });
        
        // Check which payments don't have orders yet
        const newOrders = [];
        
        for (const payment of paymentsNeedingOrders) {
            // Check if an order already exists for this payment
            const existingOrder = await Order.findOne({ payment: payment._id });
            
            if (!existingOrder) {
                // Create a new order for this payment
                const order = new Order({
                    payment: payment._id,
                    date: new Date()
                });
                
                await order.save();
                newOrders.push(order);
            }
        }
        
        res.status(200).json({
            message: `Created ${newOrders.length} new orders`,
            orders: newOrders
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get order by ID
ordersRouter.get('/:id', async (req, res) => {
    try {
        const order = await Order.findById(req.params.id).populate({
            path: 'payment',
            populate: {
                path: 'contract',
                populate: {
                    path: 'unit',
                    populate: {
                        path: 'property'
                    }
                }
            }
        });
        if (!order) return res.status(404).json({ message: 'Order not found' });
        res.json(order);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Create order
ordersRouter.post('/', async (req, res) => {
    try {
        const order = new Order(req.body);
        await order.save();
        res.status(201).json(order);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

export default ordersRouter;