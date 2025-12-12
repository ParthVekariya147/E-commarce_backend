import mongoose, { Schema, Document } from 'mongoose';

export interface IProduct extends Document {
    user: mongoose.Schema.Types.ObjectId;
    name: string;
    image: string;
    images: string[];
    brand: string;
    category: string;
    description: string;
    price: number;
    discount: number;
    countInStock: number;
    colors: string[];
    sizes: string[];
    rating: number;
    numReviews: number;
    isFeatured: boolean;
    isActive: boolean;      // <-- NEW: visible to normal users when true
}

const ProductSchema: Schema = new Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User',
    },
    name: { type: String, required: true },
    image: { type: String, required: true },
    images: [{ type: String }],
    brand: { type: String, required: true },
    category: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, default: 0 },
    discount: { type: Number, default: 0 },
    countInStock: { type: Number, required: true, default: 0 },
    colors: [String],
    sizes: [String],
    rating: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: false } // <-- NEW: default OFF (admin turns it on)
}, { timestamps: true });

export default mongoose.model<IProduct>('Product', ProductSchema);
