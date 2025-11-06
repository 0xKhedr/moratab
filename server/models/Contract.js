import { Schema, model } from 'mongoose';
const ObjectId = Schema.Types.ObjectId;

const contractSchema = new Schema({
    unit: {
        type: ObjectId, ref: 'Unit',
        required: true,
    },
    client: {
        // type: ObjectId, ref: 'Client',
        type: String, // (!) Revert
        required: true,
    },
    start: {
        type: Date,
        required: true, default: function () {
            return new Date();
        },
        set: function (date) {
            date.setHours(0, 0, 0, 0);
            return date;
        },
    },
    end: {
        type: Date,
        required: true,
        set: function (date) {
            date.setHours(0, 0, 0, 0);
            return date;
        },
    },
    interval: {
        type: Number,
        required: true,
        min: 0,
    },
    isMonthly: {
        type: Boolean,
        required: true, default: true,
    },
    fee: {
        type: Number,
        required: true,
        min: 0,
    },
    inflationRate: {
        type: Number,
        required: false,
        default: 0,
        min: 0,
        max: 100, // Max 100% inflation per year
    },
    tax: {
        type: Number,
        required: false,
        default: 0,
        min: 0,
        max: 100, // Max 100% tax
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
    document: {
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
        required: false,
    },
    purpose: {
        type: String,
        required: true,
        trim: true, lowercase: true,
        minLength: 1, maxLength: 30,
    },
    note: {
        type: String,
        required: false,
        trim: true,
        minLength: 1, maxLength: 1024,
    },
}, { virtuals: {
    payments: { options: {
        ref: 'Payment',
        localField: '_id',
        foreignField: 'contract',
    }},
}, timestamps: true, toObject: { virtuals: true, }, toJSON: { virtuals: true, }, });

const Contract = model('Contract', contractSchema);
export default Contract;
