import { Router } from 'express';
import { Types } from 'mongoose';

import {
    Unit,
    Contract,
    Payment,
} from '../models/index.js';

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

unitsRouter.post('/:unitId/contracts', async (req, res) => {
    const contractsAttributes = req.body instanceof Array ? req.body : [req.body];
    for (const contractAttributes of contractsAttributes) {
        contractAttributes.unit = req.params.unitId;
        contractAttributes.start = new Date(contractAttributes.start);
        contractAttributes.end = new Date(contractAttributes.end);
    }

    const contractsInsertions = await Contract.insertMany(contractsAttributes);
    const contracts = [];

    const paymentsAttributes = [];
    const payments = []; 
    for (const contractInsertion of contractsInsertions) {
        contracts.push(contractInsertion._id);
        payments[contractInsertion._id] = [];

        for (let duration = 0; true; duration += contractInsertion.interval) {
            const date = new Date(contractInsertion.start);
            if (contractInsertion.isMonthly) date.setMonth(date.getMonth() + duration);
            else date.setDate(date.getDate() + duration);
            if (date > contractInsertion.end) break;

            paymentsAttributes.push({
                contract: contractInsertion._id,
                due: {
                    date,
                    amount: contractInsertion.fee,
                },
                order: {
                    date,
                },
            });
        }
    }

    const paymentsInsertions = await Payment.insertMany(paymentsAttributes);
    for (const paymentInsertion of paymentsInsertions) payments[paymentInsertion.contract].push(paymentInsertion._id);

    res.status(200).json({
        status: 'success',
        message: `Created ${contractsInsertions.length} contracts(s), Created ${paymentsInsertions.length} payments`,
        data: { contracts, payments, },
    });
});

export default unitsRouter;
