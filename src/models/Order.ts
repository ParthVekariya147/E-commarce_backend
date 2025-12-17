import mongoose, { Schema, type Document } from 'mongoose';

// Interface for Order Item
interface IOrderItem {
    product: mongoose.Types.ObjectId;
    quantity: number;
    price: number;
    image: string;
    name: string;
}

// Interface for Order Document
export interface IOrder extends Document {
    user: mongoose.Types.ObjectId;
    products: IOrderItem[];
    shippingAddress: {
        address: string;
        city: string;
        postalCode: string;
        country: string;
    };
    paymentMethod: 'COD' | 'Razorpay' | 'GooglePay' | 'UPI' | 'NetBanking' | 'Card';
    paymentDetails?: {
        transactionId: string;
        method: string;
        status: string;
        email_address?: string;
    };
    paymentResult?: { // Keeping for backward compatibility or direct PayPal style integrations
        id: string;
        status: string;
        update_time: string;
        email_address: string;
    };
    paymentStatus: 'Pending' | 'Completed' | 'Failed';
    orderStatus: 'Pending' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
    trackingId?: string;
    estimatedDelivery?: Date;
    confirmedAt?: Date;
    totalAmount: number;
    paymentId?: string; // To store transaction ID from payment gateway
    isPaid: boolean;
    paidAt?: Date;
    subtotal?: number;
    discountAmount?: number;
    couponCode?: string;
    invoiceResentAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const OrderSchema = new Schema<IOrder>(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        products: [
            {
                product: {
                    type: Schema.Types.ObjectId,
                    ref: 'Product',
                    required: true,
                },
                quantity: {
                    type: Number,
                    required: true,
                    min: 1,
                },
                price: {
                    type: Number,
                    required: true,
                },
                image: {
                    type: String,
                    required: true,
                },
                name: {
                    type: String,
                    required: true,
                },
            },
        ],
        shippingAddress: {
            address: { type: String, required: true },
            city: { type: String, required: true },
            postalCode: { type: String, required: true },
            country: { type: String, required: true },
        },
        paymentMethod: {
            type: String,
            required: true,
            enum: ['COD', 'Razorpay', 'GooglePay', 'UPI', 'NetBanking', 'Card'],
        },
        paymentDetails: {
            transactionId: { type: String },
            method: { type: String },
            status: { type: String },
            email_address: { type: String },
        },
        paymentResult: {
            id: { type: String },
            status: { type: String },
            update_time: { type: String },
            email_address: { type: String },
        },
        paymentStatus: {
            type: String,
            enum: ['Pending', 'Completed', 'Failed'],
            default: 'Pending',
        },
        orderStatus: {
            type: String,
            enum: ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
            default: 'Pending',
        },
        trackingId: {
            type: String,
        },
        estimatedDelivery: {
            type: Date,
        },
        confirmedAt: {
            type: Date,
        },
        totalAmount: {
            type: Number,
            required: true,
        },
        subtotal: { type: Number },
        discountAmount: { type: Number },
        couponCode: { type: String },
        invoiceResentAt: {
            type: Date,
        },
        paymentId: {
            type: String,
        },
        isPaid: {
            type: Boolean,
            required: true,
            default: false,
        },
        paidAt: {
            type: Date,
        },
    },
    {
        timestamps: true,
    }
);

export default mongoose.model<IOrder>('Order', OrderSchema);
