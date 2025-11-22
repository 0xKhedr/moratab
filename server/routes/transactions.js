import { Router } from 'express';
import { transactionsController } from '../controllers/index.js';

const transactionsRouter = Router();

// Create a new transaction
transactionsRouter.post('/', transactionsController.createTransaction);

// Get all transactions for a unit
transactionsRouter.get('/unit/:unitId', transactionsController.getTransactionsByUnit);

// Get a single transaction
transactionsRouter.get('/:id', transactionsController.getTransaction);

// Update a transaction
transactionsRouter.put('/:id', transactionsController.updateTransaction);

// Delete a transaction
transactionsRouter.delete('/:id', transactionsController.deleteTransaction);

export default transactionsRouter;
