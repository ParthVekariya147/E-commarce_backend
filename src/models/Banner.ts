import mongoose, { Schema, type Document } from 'mongoose';

export interface IBanner extends Document {
    title: string;
    image: string;
    isActive: boolean;
}

const bannerSchema = new Schema<IBanner>({
    title: { type: String, required: true },
    image: { type: String, required: true },
    isActive: { type: Boolean, default: true }
}, {
    timestamps: true,
});

const Banner = mongoose.model<IBanner>('Banner', bannerSchema);

export default Banner;
