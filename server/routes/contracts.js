import express from 'express';
import { startSession } from 'mongoose';

import {
    Contract,
    Payment,
    Notification,
} from '../models/index.js';

const contractsRouter = express.Router();

contractsRouter.post('/', async (req, res) => {
    const contractsAttributes = req.body instanceof Array ? req.body : [req.body];
    
    const session = await startSession();
    session.startTransaction();

    const contractsInsertions = await Contract.insertMany(contractsAttributes, {
        session,
    });

    const contracts = [];
    const paymentsAttributes = [];
    const payments = {};

    for (const contractInsertion of contractsInsertions) {
        contracts.push({ _id: contractInsertion._id });
        payments[contractInsertion._id] = [];

        for (const duration = 0; true; duration += contractInsertion.interval) {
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
                actual: {
                    date,
                },
            });
        }
    }

    const paymentsInsertions = await Payment.insertMany(paymentsAttributes, {
        session,
    });
    for (const { _id, contract } of paymentsInsertions) payments[contract].push({ _id });

    session.commitTransaction();
    res.status(200).json({
        status: 'success',
        message: `Created ${contractsInsertions.length} contract(s) & ${paymentsInsertions.length} payment(s)`,
        data: {
            contracts,
            payments
        }
    });
});

contractsRouter.post('/poll', async (req, res) => {
    const past = new Date();
    past.setHours(0, 0, 0, 0);

    await Contract.aggregate([
        // { $project: {
        //     _isActive: true,
        //     end: true,
        // }},
        { $match: {
            isActive: { $eq: true },
            end: { $lt: present },
        }},
        // { $project: {
        //     _id: true,
        // }},
        { $lookup: {
            from: 'Payment',
            localField: '_id',
            foreignField: 'contract',
            pipeline: [
                { $match: {
                    actual: { $exists: false },
                }},
                // { $project: {
                //     _id: true,  
                // }},
                { $limit:
                    1
                },
                // (Q) Use count as not to create an array or is the array already created by this stage
                // (A) lookup stage always returns an array, it is repetitive to create a count field when they can just be counted in the match stage 
            ],
            as: 'payments',
        }},
        { $match: {
            'payments.0': { $exists: true },
            // (?) Is querying array size faster or truth check on a boolean
            // (?) Is accessing first element faster or size query expression
        }},
        // { $project: {
        //     _id: true,
        // }},
        { $merge: {
            into: 'Contract',
            on: '_id',
            whenMatched: [
                { $project: {
                    _id: true,
                }},
                { $set: {
                    isActive: false,
                }},
            ],
            whenNotMatched: 'discard',
        }},
    ]);

    const future = new Date();
    future.setMonth(future.getMonth() + 1);
    future.setHours(0, 0, 0, 0);

    await Contract.aggregate([
        // { $project: {
        //     isActive: true,
        //     end: true,
        // }},
        { $match: {
            isActive: { $eq: true },
            end: { $eq: future },
        }},
        { $project: {
            _id: false,
            
        }},
        { $merge: {
            into: 'Notification',
            
        }},
    ]);

    const contracts = []; 
    const notificationsAttributes = [];

    for (const { _id } of contracts) {
        contracts.push(_id);
        notificationsAttributes.push({
            subject: {
                _id,
                entity: 'Contract',
            },
            title: "Contract Expiry",
        });
    }
    const contractsUpdates = await Contract.updateMany();

    

    const notificationsInsertions = await Notification.insertMany(contractsAttributes, {
        rawResult: true,
    });

    // (!) Can not use $merge and $out even across different facets, hence two aggregations, would've also sacrificed feedback for single RTT
    
    res.status(200).json({
        status: 'success',
        data: {
            contracts
        }
    })
});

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