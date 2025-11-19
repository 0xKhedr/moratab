import { Router } from 'express';
import { Types } from 'mongoose';

import {
    Unit,
    Contract,
    Payment,
} from '../models/index.js';
import { Schedule } from '../controllers/contracts.js';

const unitsRouter = Router();

unitsRouter.get('/', async (req, res) => {
    const units = await Unit.find({}, {}, {
        lean: true,
    });

    res.status(200).json({
        status: 'success',
        message: `Fetched ${units.length} unit(s)`,
        data: { units, },
    });
});

unitsRouter.get('/:unitId', async (req, res) => {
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

unitsRouter.patch('/:unitId', async (req, res) => {
    const unitUpdate = await Unit.updateOne({
        _id: req.params.unitId,
    }, {
        $set: req.body,
    });

    res.status(200).json({
        status: 'success',
        data: null,
    });
});

unitsRouter.delete('/:unitId', async (req, res) => {
    const unitDeleteion = await Unit.deleteOne({
        _id: req.params.unitId,
    });

    res.status(200).json({
        status: 'success',
        data: null,
    });
});

unitsRouter.get('/:unitId/contracts', async (req, res) => {
    const contracts = await Contract.aggregate([
        { $match: {
            unit: { $eq: new Types.ObjectId(req.params.unitId), },
        }},
        // { $lookup: {
        //     from: 'clients',
        //     localField: 'client',
        //     foreignField: '_id',
        //     pipeline: [
        //         { $project: {
        //             name: 1,
        //         }},
        //     ],
        //     as: 'client',
        // }},
        // { $set: {
        //     client: { $arrayElemAt: ['$client', 0], },
        // }},
    ]);
    
    res.status(200).json({
        status: 'success',
        message: `Fetched ${contracts.length} contracts`,
        data: { contracts, },
    });
});

// Refactored (19/11)
unitsRouter.post('/:unitId/contracts', async (req, res) => {
    const contractsAttributes = req.body instanceof Array ? req.body : [req.body];
    for (const contractAttributes of contractsAttributes) {
        contractAttributes.unit = req.params.unitId;
    }

    const contractsInsertions = await Contract.insertMany(contractsAttributes, {
        lean: true,
    });

    const paymentsAttributes = [];
    for (const contractInsertion of contractsInsertions) {
        const schedule = new Schedule(contractInsertion);
        for (let slot = 0; slot <= schedule.tail; slot++) {
            const date = schedule.slot_to_date(slot)
            const amount = contractInsertion.fee * (1 + contractInsertion.inflationRate / 100) ** Math.floor(slot / 12) * (1 + contractInsertion.tax / 100);
        
            paymentsAttributes.push({
                contract: contractInsertion._id,
                due: { date, amount },
                extras: contractInsertion.extras,
                order: { date }
            });
        }
    }

    const paymentsInsertions = await Payment.insertMany(paymentsAttributes, {
        lean: true,
    });

    res.status(200).json({
        status: 'success',
        message: `Inserted ${contractsInsertions.length} contract(s), Inserted ${paymentsInsertions.length} payments`,
        data: null
    });
});

export default unitsRouter;
