import { Transaction } from '../models/index.js';
import { Types } from 'mongoose';

// Create a new transaction
export async function createTransaction(req, res) {
    try {
        const { unitId, date, type, amount, method, memo } = req.body;

        if (!unitId || !type || amount === undefined) {
            return res.status(400).json({
                status: 'error',
                message: 'Missing required fields: unitId, type, and amount are required',
            });
        }

        if (!['credit', 'debit'].includes(type.toLowerCase())) {
            return res.status(400).json({
                status: 'error',
                message: 'Type must be either "credit" or "debit"',
            });
        }

        const transaction = await Transaction.create({
            unit: unitId,
            date: date || new Date(),
            type: type.toLowerCase(),
            amount,
            method,
            memo,
        });

        res.status(201).json({
            status: 'success',
            message: 'Transaction created successfully',
            data: { transaction },
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: 'Failed to create transaction',
            error: error.message,
        });
    }
}

// Get all transactions for a unit
export async function getTransactionsByUnit(req, res) {
    try {
        const { unitId } = req.params;

        if (!Types.ObjectId.isValid(unitId)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid unit ID',
            });
        }

        const transactions = await Transaction.find({ unit: unitId })
            .sort({ date: -1 })
            .lean();

        res.status(200).json({
            status: 'success',
            message: `Fetched ${transactions.length} transaction(s)`,
            data: { transactions },
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch transactions',
            error: error.message,
        });
    }
}

// Get a single transaction
export async function getTransaction(req, res) {
    try {
        const { id } = req.params;

        if (!Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid transaction ID',
            });
        }

        const transaction = await Transaction.findById(id).lean();

        if (!transaction) {
            return res.status(404).json({
                status: 'error',
                message: 'Transaction not found',
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'Transaction fetched successfully',
            data: { transaction },
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch transaction',
            error: error.message,
        });
    }
}

// Update a transaction
export async function updateTransaction(req, res) {
    try {
        const { id } = req.params;
        const { date, type, amount, method, memo } = req.body;

        if (!Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid transaction ID',
            });
        }

        if (type && !['credit', 'debit'].includes(type.toLowerCase())) {
            return res.status(400).json({
                status: 'error',
                message: 'Type must be either "credit" or "debit"',
            });
        }

        const updateData = {};
        if (date) updateData.date = date;
        if (type) updateData.type = type.toLowerCase();
        if (amount !== undefined) updateData.amount = amount;
        if (method !== undefined) updateData.method = method;
        if (memo !== undefined) updateData.memo = memo;

        const transaction = await Transaction.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        );

        if (!transaction) {
            return res.status(404).json({
                status: 'error',
                message: 'Transaction not found',
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'Transaction updated successfully',
            data: { transaction },
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: 'Failed to update transaction',
            error: error.message,
        });
    }
}

// Delete a transaction
export async function deleteTransaction(req, res) {
    try {
        const { id } = req.params;

        if (!Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid transaction ID',
            });
        }

        const transaction = await Transaction.findByIdAndDelete(id);

        if (!transaction) {
            return res.status(404).json({
                status: 'error',
                message: 'Transaction not found',
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'Transaction deleted successfully',
            data: { transaction },
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: 'Failed to delete transaction',
            error: error.message,
        });
    }
}
