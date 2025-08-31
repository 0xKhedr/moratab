import { Schema, model } from 'mongoose';
const ObjectId = Schema.Types.ObjectId;

const propertySchema = new Schema({
    user: {
        type: ObjectId, ref: 'User',
        required: false, // (!) Revert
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
    picture: {
        type: {
            _id: false,
            data: {
                type: Buffer,
                required: true,
            },
            contentType: {
                type: String,
                required: true,
                trim: true, uppercase: true,
                minLength: 1, maxLength: 30,
            },
        },
        required: false,
    },
    location: {
        type: {
            _id: false,
            latitude: {
                type: Number,
                required: true,
            },
            longitude: {
                type: Number,
                required: true,
            },
        },
        required: false,
    },
    purpose: {
        type: String,
        required: true,
        trim: true, lowercase: true,
        minLength: 1, maxLength: 30,
    },
    config: {
        isPublic: {
            type: Boolean,
            required: true, default: false,
        },
        isArchived: {
            type: Boolean,
            required: true, default: false,
        },
    },
}, { virtuals: {
    units: { options: {
        ref: 'Unit',
        localField: '_id',
        foreignField: 'property',
    }},
}, timestamps: true, toObject: { virtuals: true, }, toJSON: { virtuals: true, }, });

const Property = model('Property', propertySchema);
export default Property;
