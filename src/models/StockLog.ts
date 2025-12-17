import mongoose, { Schema, Document } from 'mongoose';

// Interface for StockLog Document
export interface IStockLog extends Document {
    product: mongoose.Types.ObjectId;
    order?: mongoose.Types.ObjectId;
    changeType: 'DEDUCTION' | 'RESTOCK' | 'ADJUSTMENT';
    quantity: number;
    previousStock: number;
    newStock: number;
    reason: string;
    createdAt: Date;
}

const StockLogSchema = new Schema<IStockLog>(
    {
        product: {
            type: Schema.Types.ObjectId,
            ref: 'Product',
            required: true,
            index: true,
        },
        order: {
            type: Schema.Types.ObjectId,
            ref: 'Order',
        },
        changeType: {
            type: String,
            enum: ['DEDUCTION', 'RESTOCK', 'ADJUSTMENT'],
            required: true,
        },
        quantity: {
            type: Number,
            required: true,
        },
        previousStock: {
            type: Number,
            required: true,
        },
        newStock: {
            type: Number,
            required: true,
        },
        reason: {
            type: String,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

// Index for efficient querying by product and date
StockLogSchema.index({ product: 1, createdAt: -1 });

export default mongoose.model<IStockLog>('StockLog', StockLogSchema);
