import type { Request, Response } from 'express';
import Banner from '../models/Banner.js';

// Get All Active Banners (Public)
export const getBanners = async (req: Request, res: Response) => {
    try {
        const banners = await Banner.find({ isActive: true });
        res.json(banners);
    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// Create Banner (Admin)
export const createBanner = async (req: Request, res: Response) => {
    try {
        const { title, image, isActive } = req.body;
        const banner = new Banner({
            title,
            image,
            isActive: isActive !== undefined ? isActive : true
        });
        const createdBanner = await banner.save();
        res.status(201).json(createdBanner);
    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// Delete Banner (Admin)
export const deleteBanner = async (req: Request, res: Response) => {
    try {
        const banner = await Banner.findById(req.params.id);
        if (banner) {
            await Banner.deleteOne({ _id: banner._id });
            res.json({ message: "Banner removed" });
        } else {
            res.status(404).json({ message: "Banner not found" });
        }
    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};
