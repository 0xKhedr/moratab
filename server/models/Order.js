import { Schema, model } from 'mongoose';
const ObjectId = Schema.Types.ObjectId;

const orderSchema = new Schema({
    payment: {
        type: ObjectId, ref: 'Payment',
        required: true,
    },
    date: {
        type: Date,
        required: true, default: Date,
    },
}, { versionKey: false });

const Order = model('Order', orderSchema);
export default Order;
