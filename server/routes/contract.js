import { Router } from 'express';
import { Types } from 'mongoose';

import { 
    Contract,
    Payment
} from '../models/index.js';

const router = Router();

router.get('/', async (req, res) => {
    const { query } = req;

    const filter = {}
    if (query.unit) filter.unit = { $eq: new Types.ObjectId(query.unit) };

    const contracts = await Contract.aggregate([
        { $match: filter, },
        { $lookup: {
            from: 'clients',
            localField: 'client',
            foreignField: '_id',
            pipeline: [
                { $limit: 1, },
                { $project: {
                    name: 1,
                }},
            ],
            as: 'client',
        }},
        { $set: {
            client: { $arrayElemAt: ['$client', 0], },
        }},
    ]);
    
    res.status(200).json({
        status: 'success',
        message: `Fetched ${contracts.length} contracts`,
        data: { contracts, },
    });
});

router.post('/poll', async (req, res) => {
    const present = new Date();
    present.setHours(0, 0, 0, 0);

    await Contract.aggregate([
        { $match: {
            active: { $eq: true, },
            end: { $lt: present, },
        }},
        { $lookup: {
            from: 'payments',
            localField: '_id',
            foreignField: 'contract',
            pipeline: [
                { $match: {
                    paid: { $exists: false, },
                }},
                { $limit: 1, },
            ],
            as: 'payments',
        }},
        { $match: {
            'payments.0': { $exists: true, },
        }},
        { $merge: {
            into: 'contracts',
            on: '_id',
            whenMatched: [
                { $project: {
                    _id: 1,
                    isActive: { $literal: false, },
                }},
            ],
            whenNotMatched: 'discard',
        }},
    ]);

    res.status(200).json({
        status: 'success',
        data: null,
    });
});

// Get contract by ID
router.get('/:id', async (req, res) => {
    const contract = await Contract.findById(req.params.id).populate('unit');
    if (!contract) return res.status(404).json({ message: 'Not found' });
    
    // Get payments for this contract
    const payments = await Payment.find({ contract: contract._id });
    
    // Add payments to contract object
    const contractWithPayments = {
        ...contract.toObject(),
        payments
    };
    
    res.json(contractWithPayments);
});

// Create contract and generate payments
router.post('/', async (req, res) => {
    try {
        // Start a session for transaction
        const session = await Contract.startSession();
        let createdContract;
        
        try {
            await session.withTransaction(async () => {
                // Create the contract
                const contract = new Contract(req.body);
                await contract.save({ session });
                createdContract = contract;
                
                // Generate payments based on contract details
                const { start, length, interval, fee } = contract;
                const startDate = new Date(start);
                const paymentAmount = fee;
                
                // Create payment records
                const payments = [];
                for (let i = 0; i < length / interval; i++) {
                    const dueDate = new Date(startDate);
                    
                    // Add months or days based on contract type
                    if (contract.monthlyOrDaily === 'Monthly') {
                        dueDate.setMonth(dueDate.getMonth() + (i * interval));
                    } else { // Daily
                        dueDate.setDate(dueDate.getDate() + (i * interval));
                    }
                    
                    const payment = new Payment({
                        contract: contract._id,
                        due: {
                            date: dueDate,
                            amount: paymentAmount
                        }
                        // paid field will be added when payment is made
                    });
                    
                    await payment.save({ session });
                    payments.push(payment);
                }
            });
            
            // Return the created contract
            res.status(201).json(createdContract);
        } catch (error) {
            console.error('Transaction error:', error);
            throw error;
        } finally {
            session.endSession();
        }
    } catch (err) {
        console.error('Contract creation error:', err);
        res.status(400).json({ message: err.message });
    }
});

// Update contract
router.put('/:id', async (req, res) => {
    try {
        const contract = await Contract.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!contract) return res.status(404).json({ message: 'Not found' });
        res.json(contract);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Delete contract
router.delete('/:id', async (req, res) => {
    const contract = await Contract.findByIdAndDelete(req.params.id);
    if (!contract) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
});

export default router;