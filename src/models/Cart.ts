// src/models/Cart.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface ICartItem {
    _id?: mongoose.Types.ObjectId;
    product: mongoose.Schema.Types.ObjectId;
    qty: number;
    price: number; // snapshot price at time of add
    name?: string;
    options?: Record<string, any>;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface ICart extends Document {
    user: mongoose.Schema.Types.ObjectId;
    items: ICartItem[];

    // Financials
    subtotal: number;       // Sum of items only
    totalPrice: number;     // Final amount to pay (subtotal - discount)
    totalQty: number;

    // Coupon Details
    coupon?: {
        code: string;
        discountAmount: number; // The generic money value taken off
    } | null;

    // Methods
    recalculate: () => void; // void because we usually modify 'this' in place
    createdAt?: Date;
    updatedAt?: Date;
}

const CartItemSchema: Schema = new Schema(
    {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        qty: { type: Number, required: true, default: 1, min: 1 },
        price: { type: Number, required: true },
        name: { type: String },
        options: { type: Schema.Types.Mixed },
    },
    { timestamps: true }
);

const CartSchema: Schema = new Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
        items: { type: [CartItemSchema], default: [] },

        subtotal: { type: Number, required: true, default: 0 },
        totalPrice: { type: Number, required: true, default: 0 },
        totalQty: { type: Number, required: true, default: 0 },

        // Snapshot of the applied coupon
        coupon: {
            code: { type: String, default: null },
            discountAmount: { type: Number, default: 0 },
        },
    },
    { timestamps: true }
);

// Method to recalc totals
CartSchema.methods.recalculate = function (this: ICart) {
    let subtotal = 0;
    let totalQty = 0;

    // 1. Calculate Subtotal from Items
    if (this.items && this.items.length > 0) {
        for (const it of this.items) {
            const linePrice = (it.price || 0) * (it.qty || 0);
            subtotal += linePrice;
            totalQty += (it.qty || 0);
        }
    }

    this.subtotal = Math.round(subtotal * 100) / 100;
    this.totalQty = totalQty;

    // 2. Apply Discount (if exists)
    const discount = (this.coupon && this.coupon.discountAmount) ? this.coupon.discountAmount : 0;

    // 3. Calculate Final Total (ensure it never goes below 0)
    const finalTotal = this.subtotal - discount;
    this.totalPrice = Math.max(0, Math.round(finalTotal * 100) / 100);

    return this;
};

export default mongoose.model<ICart>('Cart', CartSchema);