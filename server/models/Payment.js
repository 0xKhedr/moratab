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
            required: true, default: function () {
                return new Date();
            },
            set: function (date) {
                date.setHours(0, 0, 0, 0);
                return date;
            },
        },
        amount: {
            type: Number,
            required: true,
        },
    },
    actual: {
        type: {
            _id: false,
            date: {
                type: Date,
                required: true, default: function () {
                    return new Date();
                },
                set: function (date) {
                    date.setHours(0, 0, 0, 0);
                    return date;
                },
            },
            amount: {
                type: Number,
                required: true,
            },
            method: {
                type: String,
                required: false,
                trim: true, lowercase: true,
                minLength: 1, maxLength: 60,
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
                        trim: true, lowercase: true,
                        minLength: 1, maxLength: 30
                    },
                },
                required: false,
            },
        },
        required: false,
    },
    order: {
        date: {
            type: Date,
            required: true, default: function () {
                return new Date();
            },
            set: function (date) {
                date.setHours(0, 0, 0, 0);
                return date;
            },
        },
        postponements: {
            type: Number,
            required: true, default: 0,
        },
    },
    note: {
        type: String,
        required: false,
        trim: true,
        minLength: 1, maxLength: 1024,
    },
    extras: {
        type: [{
            _id: false,
            name: {
                type: String,
                required: true,
                trim: true,
                minLength: 1,
                maxLength: 100,
            },
            amount: {
                type: Number,
                required: true,
                min: 0,
            },
        }],
        required: false,
        default: [],
    },
    purpose: {
        type: String,
        required: false,
        trim: true, lowercase: true,
        minLength: 1, maxLength: 30,
    },
}, { timestamps: true });

const Payment = model('Payment', paymentSchema);
export default Payment;
