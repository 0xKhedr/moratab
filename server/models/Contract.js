import { Schema, model } from 'mongoose';
const ObjectId = Schema.Types.ObjectId;

const contractSchema = new Schema({
    unit: {
        type: ObjectId, ref: 'Unit',
        required: true,
    },
    client: {
        type: ObjectId, ref: 'Client',
        required: true,
    },
    start: {
        type: Date,
        required: true, default: Date,
        set: function (date) {
            date.setHours(0, 0, 0, 0);
            return date;
        },
    },
    end: {
        type: Date,
        required: true, default: function () {
            const date = new Date(this.date);
            if (this.isMonthly) date.setFullYear(date.getFullYear + 1);
            else date.setMonth(date.getMonth + 1);
            return date;
        },
        set: function (date) {
            date.setHours(0, 0, 0, 0);
            return date;
        },
    },
    interval: {
        type: Number,
        required: true, default: function () {
            return this.isMonthly ? 1 : 7;
        },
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
        minLength: 1, maxLength: 60,
    },
    isActive: {
        type: Boolean,
        required: true, default: true,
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

// (?) Should purpose's letter case be controlled
// (!) Limit document.contentType to supported formats through ENUM
