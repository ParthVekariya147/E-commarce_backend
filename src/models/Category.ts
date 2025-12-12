import mongoose, { Schema, type Document } from 'mongoose';

export interface ICategory extends Document {
    name: string;
    slug: string;
    description?: string;
    image?: string; // URL to the image
    createdAt: Date;
    updatedAt: Date;
}

const CategorySchema = new Schema<ICategory>(
    {
        name: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },
        slug: {
            type: String,
            unique: true,
            lowercase: true
        },
        description: {
            type: String
        },
        image: {
            type: String // We will store the full URL or relative path
        }
    },
    {
        timestamps: true
    }
);

// Pre-save hook to generate slug if not provided
CategorySchema.pre('save', function (next) {
    if (this.isModified('name') || this.isNew) {
        this.slug = this.name.toLowerCase().split(' ').join('-');
    }
    next();
});

export default mongoose.model<ICategory>('Category', CategorySchema);
