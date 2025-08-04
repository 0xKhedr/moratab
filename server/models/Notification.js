import { Schema, model } from 'mongoose';
const ObjectId = Schema.Types.ObjectId;

const notificationSchema = new Schema({
    subject: {
        type: {
            _id: {
                type: ObjectId,
                required: true,
            },
            entity: {
                type: String,
                required: true,
                trim: true,
                minLength: 1, maxLength: 56,
            },
        },
        required: false,
    },
    title: {
        type: String,
        required: true,
        trim: true,
        minLength: 1, maxLength: 60,
    },
    content: {
        type: String,
        required: true, default: "",
        trim: true,
        minLength: 1, maxLength: 1024,
    },
    isRead: {
        type: Boolean,
        required: true, default: false,
    },
}, { timestamps: true });

const Notification = model('Notification', notificationSchema);
export default Notification;
