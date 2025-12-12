// import express from "express";
// import {
//     createProduct,
//     updateProduct,
//     deleteProduct,
//     getProducts,
//     getProductById,
//     getProductsByCategory,
//     searchProducts,
//     createProductReview,
//     getProductReviews
// } from "../controllers/productController.js";

// import { protect, admin } from "../middleware/authMiddleware.js";

// const router = express.Router();

// router.get("/all", protect, admin, getProducts);
// // FILTER by CATEGORY
// // GET /api/products/category/:cat
// router.get("/category/:cat", getProductsByCategory);

// // SEARCH
// // GET /api/products/search?q=keyword
// router.get("/search", searchProducts);

// // REVIEWS
// router.post("/:id/reviews", protect, createProductReview);
// router.get("/:id/reviews", getProductReviews);

// // Existing routes
// router.get("/", getProducts); // list (only active for normal users)
// router.get("/:id", getProductById);
// router.post("/create", protect, admin, createProduct);
// router.put("/update/:id", protect, admin, updateProduct);
// router.delete("/delete/:id", protect, admin, deleteProduct);

// export default router;


import express from "express";
import {
    createProduct,
    updateProduct,
    deleteProduct,
    getProducts,       // Public walo
    getAdminProducts,  // <-- AA NAVO IMPORT KARO
    getProductById,
    getProductsByCategory,
    searchProducts,
    createProductReview,
    getProductReviews
} from "../controllers/productController.js";

import { protect, admin } from "../middleware/authMiddleware.js";

const router = express.Router();

// ==========================================
// ADMIN ROUTES (Sauthi Upar Rakho)
// ==========================================

// 1. Admin mate Badhi Product (Active + Inactive)
// GET /api/products/admin-list
router.get("/admin-list", protect, admin, getAdminProducts);


// ==========================================
// PUBLIC / USER ROUTES
// ==========================================

// 2. Filter & Search
router.get("/category/:cat", getProductsByCategory);
router.get("/search", searchProducts);

// 3. Reviews
router.post("/:id/reviews", protect, createProductReview);
router.get("/:id/reviews", getProductReviews);

// 4. Normal Users mate List (Only Active)
// GET /api/products
router.get("/", getProducts);

// 5. Single Product (Aa always last rakho get ma)
router.get("/:id", getProductById);


// ==========================================
// ADMIN OPERATIONS (Create/Update/Delete)
// ==========================================
router.post("/create", protect, admin, createProduct);
router.put("/update/:id", protect, admin, updateProduct);
router.delete("/delete/:id", protect, admin, deleteProduct);

export default router;