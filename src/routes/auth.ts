import { Router, type Request, type Response } from "express";

const authRouter = Router();

// GET /auth/ping
authRouter.get("/test", (req: Request, res: Response): void => {
  res.status(200).json({
    message: "Auth route is working 🚀",
  });
});

authRouter.post("/register", (req: Request, res: Response) => {
  res.status(201).json({ message: "Register route placeholder" });
});

// POST /api/auth/login
authRouter.post("/login", (req: Request, res: Response) => {
  res.status(200).json({ message: "Login route placeholder" });
});

export default authRouter;
