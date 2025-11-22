import { Schema, model } from 'mongoose';
const ObjectId = Schema.Types.ObjectId;

const transactionSchema = new Schema({
    unit: {
        type: ObjectId, ref: 'Unit',
        required: true,
    },
    date: {
        type: Date,
        required: true, 
        default: function () { return new Date(); },
    },
    type: {
        type: String,
        required: true,
        enum: ['credit', 'debit'],
        lowercase: true,
        trim: true,
    },
    amount: {
        type: Number,
        required: true,
        min: 0,
    },
    method: {
        type: String,
        required: false,
        trim: true,
        minLength: 1, 
        maxLength: 100,
    },
    memo: {
        type: String,
        required: false,
        trim: true,
        minLength: 1, 
        maxLength: 500,
    },
}, { 
    timestamps: true, 
    toObject: { virtuals: true }, 
    toJSON: { virtuals: true },
});

// Index for efficient queries
transactionSchema.index({ unit: 1, date: -1 });
transactionSchema.index({ type: 1 });

const Transaction = model('Transaction', transactionSchema);

export default Transaction;
