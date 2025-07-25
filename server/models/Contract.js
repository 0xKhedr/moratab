import { Schema, model } from 'mongoose';
const ObjectId = Schema.Types.ObjectId;

const contractSchema = new Schema({
    client: {
        type: ObjectId, ref: 'Client',
        required: true,
    },
    unit: {
        type: ObjectId, ref: 'Unit',
        required: true,
    },
    start: {
        type: Date,
        required: true, default: Date,
    },
    length: {
        type: Number,
        required: true,
        min: 0,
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
        trim: true,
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
