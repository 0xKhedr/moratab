import express from 'express';
import { Property, Unit, Contract } from '../models/index.js';

const router = express.Router();

// Get all properties
router.get('/', async (req, res) => {
    const properties = await Property.find().populate('owner', 'name');
    // For each property, fetch its units
    const propertiesWithUnits = await Promise.all(properties.map(async (property) => {
        const units = await Unit.find({ property: property._id });
        let totalContracts = 0;
        for (const unit of units) {
            const contracts = await Contract.find({ unit: unit._id });
            totalContracts += contracts.length;
        }
        const propertyObj = property.toObject();
        propertyObj.units = units;
        propertyObj.totalContracts = totalContracts;
        return propertyObj;
    }));
    res.json(propertiesWithUnits);
});

// Get property by ID
router.get('/:id', async (req, res) => {
    const property = await Property.findById(req.params.id).populate('owner', 'name');
    if (!property) return res.status(404).json({ message: 'Not found' });
    // Fetch units for this property
    const units = await Unit.find({ property: property._id }).populate('contracts');
    const propertyObj = property.toObject();
    propertyObj.units = units;
    res.json(propertyObj);
});

// Create property
router.post('/', async (req, res) => {
    try {
        // Remove owner from body and set it from req.user
        const propertyData = { ...req.body };
        if (req.user && req.user._id) {
            propertyData.owner = req.user._id;
        }
        // Removed default purpose logic; frontend will handle it
        const property = new Property(propertyData);
        await property.save();
        res.status(201).json(property);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Update property
router.put('/:id', async (req, res) => {
    try {
        const property = await Property.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!property) return res.status(404).json({ message: 'Not found' });
        res.json(property);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Delete property
router.delete('/:id', async (req, res) => {
    const property = await Property.findByIdAndDelete(req.params.id);
    if (!property) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
});

export default router;