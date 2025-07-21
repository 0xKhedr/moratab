import { Schema, model } from 'mongoose';
const ObjectId = Schema.Types.ObjectId;

const notificationSchema = new Schema({
    recipient: {
        type: ObjectId, ref: 'User',
        required: true,
    },
    content: {
        type: String,
        required: true,
        trim: true,
        minLength: 1, maxLength: 1024,
    },
    link: {
        type: String,
        required: false,
        trim: true, lowercase: true,
        minLength: 1, maxLength: 2048,
    },
    isRead: {
        type: Boolean,
        required: true, default: false,
    },
}, { versionKey: false });

const Notification = model('Notification', notificationSchema);
export default Notification;

// (!) Implement a regular expression for link
