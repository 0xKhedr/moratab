import express from 'express';
import { Contract } from '../models/index.js';

const router = express.Router();

// Get all contracts
router.get('/', async (req, res) => {
    const contracts = await Contract.find();
    res.json(contracts);
});

// Get contract by ID
router.get('/:id', async (req, res) => {
    const contract = await Contract.findById(req.params.id);
    if (!contract) return res.status(404).json({ message: 'Not found' });
    res.json(contract);
});

// Create contract
router.post('/', async (req, res) => {
    try {
        const contract = new Contract(req.body);
        await contract.save();
        res.status(201).json(contract);
    } catch (err) {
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