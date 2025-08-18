import { Router } from 'express';
import { Types } from 'mongoose';

import {
    Unit,
    Property,
} from '../models/index.js';

const router = Router();

router.get('/:unitId', async (req, res) => {
    const unit = (await Unit.aggregate([
        { $match: {
            _id: { $eq: new Types.ObjectId(req.params.unitId), },
        }},
        { $lookup: {
            from: 'properties',
            localField: 'property',
            foreignField: '_id',
            pipeline: [
                { $limit: 1, },
                { $project: {
                    name: 1,
                }},
            ],
            as: 'property',
        }},
        { $set: {
            property: { $arrayElemAt: ['$property', 0], }
        }},
    ]))[0] ?? null;

    res.status(200).json({
        status: 'success',
        data: { unit, },
    });
});

// Get all units
router.get('/', async (req, res) => {
    const units = await Unit.find();
    res.json(units);
});

// Get unit by ID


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