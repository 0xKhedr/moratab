import { Schema, model } from 'mongoose';
const ObjectId = Schema.Types.ObjectId;

const unitSchema = new Schema({
    property: {
        type: ObjectId, ref: 'Property',
        required: true,
    },
    name: {
        type: String,
        required: true,
        trim: true,
        minLength: 3, maxLength: 60,
    },
    description: {
        type: String,
        required: false,
        trim: true,
        minLength: 1, maxLength: 1024,
    },
    position: {
        type: {
            _id: false,
            number: {
                type: Number,
                required: true, default: 0,
                min: 0,
            },
            floor: {
                type: Number,
                required: true, default: 0,
                min: 0,
            },
        },
        required: true, default: {},
    },
    purpose: {
        type: String,
        required: true,
        trim: true, lowercase: true,
        minLength: 1, maxLength: 60,
    },
    config: {
        isPublic: {
            type: Boolean,
            required: true, default: false,
        },
    },
}, { virtuals: {
    contracts: { options: {
        ref: 'Contract',
        localField: '_id',
        foreignField: 'unit',
    }},
}, timestamps: true, toObject: { virtuals: true, }, toJSON: { virtuals: true, }, });

const Unit = model('Unit', unitSchema);
export default Unit;

// (?) Should purpose's letter case be controlled
