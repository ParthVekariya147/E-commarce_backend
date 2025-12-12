import mongoose, { Schema, type Document } from 'mongoose';

export interface IReview extends Document {
    name: string;
    rating: number;
    comment: string;
    user: mongoose.Types.ObjectId;
    product: mongoose.Types.ObjectId;
}

const reviewSchema = new Schema<IReview>({
    name: { type: String, required: true },
    rating: { type: Number, required: true },
    comment: { type: String, required: true },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User',
    },
    product: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Product',
    },
}, {
    timestamps: true,
});

const Review = mongoose.model<IReview>('Review', reviewSchema);

export default Review;
