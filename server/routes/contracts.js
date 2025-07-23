import express from 'express';
import { Contract, Payment } from '../models/index.js';

const contractsRouter = express.Router();

// Get all contracts
contractsRouter.get('/', async (req, res) => {
    const contracts = await Contract.find().populate('unit');
    
    // Get payments for each contract
    const contractsWithPayments = await Promise.all(contracts.map(async (contract) => {
        const payments = await Payment.find({ contract: contract._id });
        return {
            ...contract.toObject(),
            payments
        };
    }));
    
    res.json(contractsWithPayments);
});

// Get contract by ID
contractsRouter.get('/:id', async (req, res) => {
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
contractsRouter.post('/', async (req, res) => {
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
contractsRouter.put('/:id', async (req, res) => {
    try {
        const contract = await Contract.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!contract) return res.status(404).json({ message: 'Not found' });
        res.json(contract);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Delete contract
contractsRouter.delete('/:id', async (req, res) => {
    const contract = await Contract.findByIdAndDelete(req.params.id);
    if (!contract) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
});

export default contractsRouter;