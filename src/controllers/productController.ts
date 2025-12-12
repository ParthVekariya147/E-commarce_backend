import { type Request, type Response } from 'express';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import type { AuthRequest } from '../middleware/authMiddleware.js';

// 1. CREATE
export const createProduct = async (req: AuthRequest, res: Response) => {
    try {
        const {
            name, price, description, image, brand, category, countInStock,
            images, colors, sizes, discount, isFeatured, isActive
        } = req.body;

        // req.user is set by protect middleware and route already protected+admin
        const product = new Product({
            user: req.user._id,
            name,
            price,
            description,
            image,
            images,
            brand,
            category,
            countInStock,
            colors,
            sizes,
            discount,
            isFeatured,
            isActive: !!isActive // admin can set true/false, default false
        });

        const createdProduct = await product.save();
        res.status(201).json(createdProduct);
    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// 2. UPDATE
export const updateProduct = async (req: Request, res: Response) => {
    try {
        const product = await Product.findById(req.params.id);

        if (product) {
            product.name = req.body.name ?? product.name;
            product.price = req.body.price ?? product.price;
            product.description = req.body.description ?? product.description;
            product.image = req.body.image ?? product.image;
            product.brand = req.body.brand ?? product.brand;
            product.category = req.body.category ?? product.category;
            product.countInStock = req.body.countInStock ?? product.countInStock;

            product.images = req.body.images ?? product.images;
            product.colors = req.body.colors ?? product.colors;
            product.sizes = req.body.sizes ?? product.sizes;
            product.discount = req.body.discount ?? product.discount;
            product.isFeatured = req.body.isFeatured !== undefined ? req.body.isFeatured : product.isFeatured;

            // NEW: allow admin to toggle active status
            if (req.body.isActive !== undefined) {
                product.isActive = !!req.body.isActive;
            }

            const updatedProduct = await product.save();
            res.json(updatedProduct);
        } else {
            res.status(404).json({ message: "Product not found" });
        }
    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// 3. DELETE
export const deleteProduct = async (req: Request, res: Response) => {
    try {
        const product = await Product.findById(req.params.id);

        if (product) {
            await Product.deleteOne({ _id: product._id });
            res.json({ message: "Product removed successfully" });
        } else {
            res.status(404).json({ message: "Product not found" });
        }
    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// 4. GET ALL PRODUCTS
// export const getProducts = async (req: AuthRequest | Request, res: Response) => {
//     try {
//         // If admin (signed in and isAdmin) => return all products (including inactive)
//         // Else => return only active products
//         // We check req.user?.isAdmin safely — AuthRequest has user; plain Request may not.
//         const isAdmin = (req as AuthRequest).user?.isAdmin;

//         const filter = isAdmin ? {} : { isActive: true };
//         const products = await Product.find(filter);
//         res.json(products);
//     } catch (error: any) {
//         res.status(500).json({ message: "Server Error", error: error.message });
//     }
// };


export const getProducts = async (req: Request, res: Response) => {
    try {
        // Ahiya have koi if-else check nai, sidhu Active j return karshe
        const products = await Product.find({ isActive: true });
        res.json(products);
    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// 2. ADMIN MATE (All Products: Active + Inactive) -- NEW FUNCTION
export const getAdminProducts = async (req: Request, res: Response) => {
    try {
        // Admin mate badhu j malse (filter vagar)
        const products = await Product.find({});
        res.json(products);
    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};
// 5. GET SINGLE PRODUCT
export const getProductById = async (req: AuthRequest | Request, res: Response) => {
    try {
        const product = await Product.findById(req.params.id);
        if (product) {
            const isAdmin = (req as AuthRequest).user?.isAdmin;

            if (product.isActive || isAdmin) {
                // Active products are visible to everyone; inactive visible only to admin
                res.json(product);
            } else {
                // Not active & not admin -> not found / not visible
                res.status(404).json({ message: "Product not found" });
            }
        } else {
            res.status(404).json({ message: "Product not found" });
        }
    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};
export const getProductsByCategory = async (req: Request, res: Response) => {
    try {
        const categoryParam = req.params.cat;
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        // Case-insensitive exact or partial match on category
        const filter = { category: { $regex: categoryParam, $options: 'i' }, isActive: true };

        const [total, products] = await Promise.all([
            Product.countDocuments(filter),
            Product.find(filter).skip(skip).limit(limit)
        ]);

        res.json({
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            data: products
        });
    } catch (error: any) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// --- Search Products ---
export const searchProducts = async (req: AuthRequest | Request, res: Response) => {
    try {
        const q = String(req.query.q || '').trim();
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        if (!q) {
            return res.status(400).json({ message: 'Query parameter q is required' });
        }

        // If the requester is admin (sent Authorization token and isAdmin), include inactive products else only active
        const isAdmin = (req as AuthRequest).user?.isAdmin;
        const baseFilter: any = isAdmin ? {} : { isActive: true };

        // Search on name, brand, category, description (partial, case-insensitive)
        const regex = { $regex: q, $options: 'i' };
        const searchFilter = {
            ...baseFilter,
            $or: [
                { name: regex },
                { brand: regex },
                { category: regex },
                { description: regex },
            ]
        };

        const [total, products] = await Promise.all([
            Product.countDocuments(searchFilter),
            Product.find(searchFilter).skip(skip).limit(limit)
        ]);

        res.json({
            query: q,
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            data: products
        });
    } catch (error: any) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// 6. CREATE PRODUCT REVIEW
export const createProductReview = async (req: AuthRequest, res: Response) => {
    try {
        const { rating, comment } = req.body;
        const product = await Product.findById(req.params.id);

        if (product) {
            const alreadyReviewed = await Review.findOne({
                product: req.params.id,
                user: req.user._id,
            });

            if (alreadyReviewed) {
                return res.status(400).json({ message: 'Product already reviewed' });
            }

            const review = new Review({
                name: req.user.name,
                rating: Number(rating),
                comment,
                user: req.user._id,
                product: product._id,
            });

            await review.save();

            // Recalculate rating
            const reviews = await Review.find({ product: product._id });
            const numReviews = reviews.length;
            const avgRating =
                reviews.reduce((acc, item) => item.rating + acc, 0) / reviews.length;

            product.numReviews = numReviews;
            product.rating = avgRating;

            await product.save();
            res.status(201).json({ message: 'Review added' });
        } else {
            res.status(404).json({ message: 'Product not found' });
        }
    } catch (error: any) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// 7. GET PRODUCT REVIEWS
export const getProductReviews = async (req: Request, res: Response) => {
    try {
        const reviews = await Review.find({ product: req.params.id });
        res.json(reviews);
    } catch (error: any) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};