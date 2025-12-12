import type { Response } from 'express';
import Wishlist from '../models/Wishlist.js';
import type { AuthRequest } from '../middleware/authMiddleware.js';

// Toggle Wishlist (Add if not exists, Remove if exists)
export const toggleWishlist = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user._id;
        const { productId } = req.body;

        if (!productId) {
            return res.status(400).json({ message: "Product ID is required" });
        }

        let wishlist = await Wishlist.findOne({ user: userId });

        if (!wishlist) {
            // Create new wishlist
            wishlist = new Wishlist({ user: userId, products: [productId] });
            await wishlist.save();
            return res.status(201).json({ message: "Product added to wishlist", wishlist });
        }

        // Check if product already exists
        const index = wishlist.products.indexOf(productId);

        if (index === -1) {
            // Add
            wishlist.products.push(productId);
            await wishlist.save();
            res.json({ message: "Product added to wishlist", wishlist });
        } else {
            // Remove
            wishlist.products.splice(index, 1);
            await wishlist.save();
            res.json({ message: "Product removed from wishlist", wishlist });
        }

    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// Get User Wishlist
export const getWishlist = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user._id;
        const wishlist = await Wishlist.findOne({ user: userId }).populate('products', 'name price image brand category');

        if (!wishlist) {
            return res.json({ products: [] }); // return empty list if no wishlist record (or create one implicitly)
        }

        res.json(wishlist);
    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};
