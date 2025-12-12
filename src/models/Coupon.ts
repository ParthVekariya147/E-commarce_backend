// src/models/Coupon.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface ICoupon extends Document {
    code: string;
    type: 'percent' | 'fixed';
    amount: number;
    minPurchase?: number;
    expiresAt?: Date;
    usageLimit?: number;
    usedCount?: number;
    active: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

const CouponSchema: Schema = new Schema(
    {
        code: { type: String, required: true, unique: true, uppercase: true, trim: true },
        type: { type: String, enum: ['percent', 'fixed'], required: true },
        amount: { type: Number, required: true },
        minPurchase: { type: Number, default: 0 },
        expiresAt: { type: Date },
        usageLimit: { type: Number },
        usedCount: { type: Number, default: 0 },
        active: { type: Boolean, default: true },
    },
    { timestamps: true }
);

export default mongoose.model<ICoupon>('Coupon', CouponSchema);
