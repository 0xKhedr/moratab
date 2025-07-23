import express from 'express';
import { Property, Unit } from '../models/index.js';

const propertiesRouter = express.Router();

// Get all properties
propertiesRouter.get('/', async (req, res) => {
    const properties = await Property.find().populate('owner', 'name');
    res.json(properties);
});

// Get property by ID
propertiesRouter.get('/:id', async (req, res) => {
    const property = await Property.findById(req.params.id).populate('owner', 'name');
    if (!property) return res.status(404).json({ message: 'Not found' });
    // Fetch units for this property
    const units = await Unit.find({ property: property._id }).populate('contracts');
    const propertyObj = property.toObject();
    propertyObj.units = units;
    res.json(propertyObj);
});

// Create property
propertiesRouter.post('/', async (req, res) => {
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
propertiesRouter.put('/:id', async (req, res) => {
    try {
        const property = await Property.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!property) return res.status(404).json({ message: 'Not found' });
        res.json(property);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Delete property
propertiesRouter.delete('/:id', async (req, res) => {
    const property = await Property.findByIdAndDelete(req.params.id);
    if (!property) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
});

export default propertiesRouter;