import { Schema, model } from 'mongoose';
const ObjectId = Schema.Types.ObjectId;

const paymentSchema = new Schema({
    contract: {
        type: ObjectId, ref: 'Contract',
        required: true,
    },
    due: {
        date: {
            type: Date,
            required: true,
        },
        amount: {
            type: Number,
            required: true,
        },
    },
    actual: {
        date: {
            type: Date,
            required: true, default: Date,
        },
        method: {
            type: String,
            required: true,
            trim: true,
            minLength: 1, maxLength: 60,
        },
        amount: {
            type: Number,
            required: true,
        },
        proof: {
            type: {
                _id: false,
                data: {
                    type: Buffer,
                    required: true,
                },
                contentType: {
                    type: String,
                    required: true,
                    trim: true,
                    minLength: 1, maxLength: 30
                }
            },
            required: true,
        },
    },
    note: {
        type: String,
        required: false,
        trim: true,
        minLength: 1, maxLength: 1024,
    },
}, { versionKey: false });

const Payment = model('Payment', paymentSchema);
export default Payment;

// (!) Limit actual.proof.contentType to supported formats through ENUM
