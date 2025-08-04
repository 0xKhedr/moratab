import { Schema, model } from 'mongoose';
const ObjectId = Schema.Types.ObjectId;

const clientSchema = new Schema({
    contract: {
        type: ObjectId, ref: 'Contract',
        required: true,
    },
    name: {
        type: String,
        required: true,
        trim: true,
        minLength: 3, maxLength: 60,
    },
    phone: {
        type: String, match: /(?:\+\d{1,3} ?)?(?:\(\d+\) ?)?(?:(?:\d{2,4}(?:[- ](?=\d{2}))?)+|\d+)/,
        required: true,
        trim: true,
        minLength: 3, maxLength: 23,
    },
    tenant: {
        type: {
            _id: false,
        },
        required: false,
    },
    doctor: {
        type: {
            _id: false,
            speciality: {
                type: String,
                required: false,
                lowercase: true, trim: true,
                minLength: 1, maxLength: 60,
            },
            isDeclared: {
                type: Boolean,
                required: true, default: false,
            },
        },
        required: false,
    },
}, { timestamps: true });

const Client = model('Client', clientSchema);
export default Client;
