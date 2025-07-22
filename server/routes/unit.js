import express from 'express';
import { Unit, Property } from '../models/index.js';

const router = express.Router();

// Get all units
router.get('/', async (req, res) => {
    const units = await Unit.find();
    res.json(units);
});

// Get unit by ID
router.get('/:id', async (req, res) => {
    const unit = await Unit.findById(req.params.id).populate('property', 'name').populate('contracts');
    if (!unit) return res.status(404).json({ message: 'Not found' });
    res.json(unit);
});

// Create unit
router.post('/', async (req, res) => {
    try {
        const { property: propertyId, ...unitData } = req.body;
        // Fetch the property to get the owner
        const property = await Property.findById(propertyId);
        if (!property) {
            return res.status(400).json({ message: 'Property not found' });
        }
        // Set the owner from the property
        const unit = new Unit({ ...unitData, property: propertyId, owner: property.owner });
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