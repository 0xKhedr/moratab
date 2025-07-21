import express from 'express';
import { Unit } from '../models/index.js';

const router = express.Router();

// Get all units
router.get('/', async (req, res) => {
    const units = await Unit.find();
    res.json(units);
});

// Get unit by ID
router.get('/:id', async (req, res) => {
    const unit = await Unit.findById(req.params.id);
    if (!unit) return res.status(404).json({ message: 'Not found' });
    res.json(unit);
});

// Create unit
router.post('/', async (req, res) => {
    try {
        const unit = new Unit(req.body);
        await unit.save();
        res.status(201).json(unit);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Update unit
router.put('/:id', async (req, res) => {
    try {
        const unit = await Unit.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!unit) return res.status(404).json({ message: 'Not found' });
        res.json(unit);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Delete unit
router.delete('/:id', async (req, res) => {
    const unit = await Unit.findByIdAndDelete(req.params.id);
    if (!unit) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
});

export default router; 