/**
 * One-shot script — deletes all payment records with a due date before 2026-07-01.
 * Run from moratab/server/:
 *   node --env-file-if-exists=.env routes/delete-old-payments.js
 */

import mongoose from 'mongoose';
import Payment  from '../models/Payment.js';

const MONGO_URI      = process.env.MONGO_URI      ?? 'mongodb://localhost:27017/';
const MONGO_USERNAME = process.env.MONGO_USERNAME ?? 'admin';
const MONGO_PASSWORD = process.env.MONGO_PASSWORD ?? 'admin';

await mongoose.connect(MONGO_URI, {
  dbName: 'moratab',
  auth: { username: MONGO_USERNAME, password: MONGO_PASSWORD },
});

const result = await Payment.deleteMany({ 'due.date': { $lt: new Date('2026-07-01') } });
console.log(`Deleted ${result.deletedCount} payments with due date before 2026-07-01.`);

await mongoose.disconnect();
