import { Schema, model } from 'mongoose';
const ObjectId = Schema.Types.ObjectId;

const orderSchema = new Schema({
    payment: {
        type: ObjectId, ref: 'Payment',
        required: true,
    },
    date: {
        type: Date,
        required: true, default: function () {
            return new Date();
        },
        set: (date) => {
            date.setHours(0, 0, 0, 0);
        },
    },
    postponements: {
        type: Number,
        required: true, default: 0,
        min: 0,
    },
}, { timestamps: true, });

const Order = model('Order', orderSchema);
export default Order;
