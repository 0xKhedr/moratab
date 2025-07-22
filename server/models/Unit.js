import { Schema, model } from 'mongoose';
const ObjectId = Schema.Types.ObjectId;

const unitSchema = new Schema({
    owner: { // (!) Authorization
        type: ObjectId, ref: 'User',
        required: true,
    },
    property: {
        type: ObjectId, ref: 'Property',
        required: true,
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
        required: false, default: {},
    },
    purpose: {
        type: String,
        required: true,
        trim: true,
        minLength: 1, maxLength: 60,
    },
    config: {
        isPublic: {
            type: Boolean,
            required: true, default: false,
        },
    },
    note: {
        type: String,
        required: false,
        trim: true,
        minLength: 1, maxLength: 1024,
    },
    status: {
        type: String,
        required: true,
        enum: ['مشغول', 'شاغر'],
        default: 'شاغر',
    },
}, { versionKey: false, toJSON: { virtuals: true },
  toObject: { virtuals: true }});

unitSchema.virtual('contracts', {
    ref: 'Contract',
    localField: '_id',
    foreignField: 'unit'
});

const Unit = model('Unit', unitSchema);
export default Unit;

// (?) Should purpose's letter case be controlled
