import type { Request, Response } from 'express';
import Category from '../models/Category.js';

// --- Create Category ---
export const createCategory = async (req: Request, res: Response) => {
    try {
        const { name, description } = req.body;
        let imageUrl = '';

        // Check if file is uploaded
        if (req.file) {
            // If local upload, construct the path
            // In production, this would be a Cloudinary URL
            imageUrl = `/uploads/${req.file.filename}`;
        }

        const newCategory = new Category({
            name,
            description,
            image: imageUrl
        });

        await newCategory.save();
        res.status(201).json(newCategory);

    } catch (error: any) {
        if (error.code === 11000) {
            return res.status(400).json({ message: "Category already exists" });
        }
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// --- Get All Categories ---
export const getAllCategories = async (req: Request, res: Response) => {
    try {
        const categories = await Category.find({});
        res.json(categories);
    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// --- Update Category ---
export const updateCategory = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;

        const category = await Category.findById(id);
        if (!category) return res.status(404).json({ message: "Category not found" });

        if (name) category.name = name;
        if (description) category.description = description;

        // Update image if new one provided
        if (req.file) {
            category.image = `/uploads/${req.file.filename}`;
        }

        // Slug will auto-update via pre-save hook if name changed
        await category.save();

        res.json(category);

    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// --- Delete Category ---
export const deleteCategory = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const category = await Category.findByIdAndDelete(id);

        if (!category) return res.status(404).json({ message: "Category not found" });

        res.json({ message: "Category removed" });

    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};
