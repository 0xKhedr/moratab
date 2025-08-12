import express from 'express';
import { Property, Unit, Contract } from '../models/index.js';

const router = express.Router();

// Get all properties
router.get('/', async (req, res) => {
    // const properties = await Property.find({}, {}, {
    //     lean: { virtuals: true },
    //     populate: [
    //         {
    //             path: 'units',
    //             populate: {
    //                 path: 'contracts',
    //                 match: {
    //                     isActive: { $eq: true },
    //                 },
    //             },
    //         }
    //     ],
    // });

    const properties = await Property.aggregate([
        { $lookup: {
            from: 'units',
            localField: '_id',
            foreignField: 'property',
            pipeline: [
                { $lookup: {
                    from: 'contracts',
                    localField: '_id',
                    foreignField: 'unit',
                    pipeline: [
                        { $match: {
                            isActive: { $eq: true, },
                        }},
                    ],
                    as: 'contracts',
                }},
            ],
            as: 'units',
        }},
    ]);

    res.status(200).json({
        status: 'success',
        data: {
            properties
        }
    });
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