import { Schema, model } from 'mongoose';
const ObjectId = Schema.Types.ObjectId;

const userSchema = new Schema({
    username: {
        type: String, match: /(?:[a-zA-Z0-9]|[_.](?=[a-zA-Z0-9]|$)){3,30}/,
        required: true,
        unique: true,
        trim: true,
        minLength: 3, maxLength: 30,
    },
    password: {
        type: String,
        required: true,
        select: false,
    },
    name: {
        type: String,
        required: true, default: () => this.username,
        trim: true,
        minLength: 3, maxLength: 60,
    },
    email: {
        type: String, match: /[\w.+%-]{1,64}@[a-z0-9.-]+\.[a-z]{2,63}/, // (C) https://www.regular-expressions.info/email.html
        required: true,
        trim: true, lowercase: true,
        minLength: 3, maxLength: 320,
    },
    phone: {
        type: String, match: /(?:\+\d{1,3} ?)?(?:\(\d+\) ?)?(?:(?:\d{2,4}(?:[- ](?=\d{2}))?)+|\d+)/,
        required: false,
        trim: true,
        minLength: 3, maxLength: 23,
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
    authority: {
        type: Number,
        required: true, default: 1,
        min: 0, max: 2, // (!) Revoked, Default, Admin
    },
    config: {
        isPublic: {
            type: Boolean,
            required: true, default: false,
        },
        forecast: {
            type: Number,
            required: true, default: 3,
            min: 1,
        },
    },
}, { virtuals: {
    properties: { options: {
        ref: 'Property',
        localField: '_id',
        foreignField: 'parent',
    }},
    grants: { options: {
        ref: 'Permit',
        localField: '_id',
        foreignField: 'issuer',
    }},
    priviledges: { options : {
        ref: 'Permit',
        localField: '_id',
        foreignField: 'holder',
    }},
    notifications: { options: {
        ref: 'Notification',
        localField: '_id',
        foreignField: 'recipient',
    }},
}, timestamps: true, toObject: { virtuals: true, }, toJSON: { virtuals: true, }, });

const User = model('User', userSchema);
export default User;

// (!) Limit image.contentType to supported formats through ENUM
// (!) Create an ENUM for clearance
