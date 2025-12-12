import express, { type Express, type Request, type Response } from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";

// 👇 જૂનું authRouter કાઢી નાખ્યું અને નવા બે Routers ઉમેર્યા
import adminRoutes from "./routes/adminRoutes.js"; // અથવા .js વગર, તમારા config મુજબ
import userRoutes from "./routes/userRoutes.js";
import authRouter from "./routes/auth.js";
import Product from "./models/Product.js";
import productRoutes from "./routes/productRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import bannerRoutes from "./routes/bannerRoutes.js";
import supportRoutes from "./routes/supportRoutes.js";

// Load env vars
dotenv.config();

const app: Express = express();

// 🧩 Middlewares
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

// Morgan Logger (Development mode માં જ ચલાવવું સારું)
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// 🏁 Test route
app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    message: "Welcome to the E-Commerce API 🚀",
  });
});

app.use("/api/auth", authRouter);
app.use("/api/admin", adminRoutes); // Admin લોગિન માટે: /api/admin/login
app.use("/api/users", userRoutes);  // User લોગિન માટે: /api/users/login
app.use("/api/products", productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/support', supportRoutes);

export default app;