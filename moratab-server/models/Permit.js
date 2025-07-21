import { Schema, model } from 'mongoose';
const ObjectId = Schema.Types.ObjectId;

const permitSchema = new Schema({
    issuer: {
        type: ObjectId, ref: 'User',
        required: true,
    },
    holder: {
        type: ObjectId, ref: 'User',
        required: true,
    },
    subject: {
        type: {
            _id: {
                type: ObjectId,
                required: true,
            },
            collection: {
                type: String,
                required: true,
                trim: true,
                minLength: 1, maxLength: 56,
            },
        },
        required: false,
    },
    authority: {
        type: Number,
        required: true, default: 1,
        min: 0, max: 2, // (!) Default, View, Edit
    },
    isInvite: {
        type: Boolean,
        required: true, default: true,
    },
    isActive: {
        type: Boolean,
        required: true, default: false,
    },
    note: {
        type: String,
        required: false,
        trim: true,
        minLength: 1, maxLength: 1024,
    },
}, { versionKey: false });

const Permit = model('Permit', permitSchema);
export default Permit;
