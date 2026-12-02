
import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../database";
import { authenticateToken, AuthRequest } from "../middleware/auth";
import { authorizeRoles } from "../middleware/authorize";

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// Customer login
router.post("/login", async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid login details",
      });
    }

    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({
        error: "Invalid email or password",
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        error: "Invalid email or password",
      });
    }

    const jwtSecret = process.env.JWT_SECRET;

    if (
      !jwtSecret ||
      jwtSecret === "replace_this_with_a_long_random_secret"
    ) {
      return res.status(500).json({
        error: "Authentication is not configured",
      });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      jwtSecret,
      { expiresIn: "1h" }
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login failed:", error);

    return res.status(500).json({
      error: "Login failed",
    });
  }
});

// Protected endpoint: retrieve authenticated user
router.get(
  "/me",
  (req, res, next) => {
    authenticateToken(req as AuthRequest, res, next);
  },
  (req, res) => {
    const authenticatedReq = req as AuthRequest;

    return res.status(200).json({
      message: "Authenticated user retrieved successfully",
      user: authenticatedReq.user,
    });
  }
);

// ADMIN-only endpoint
router.get(
  "/admin",
  (req, res, next) => {
    authenticateToken(req as AuthRequest, res, next);
  },
  (req, res, next) => {
    authorizeRoles("ADMIN")(req as AuthRequest, res, next);
  },
  (_req, res) => {
    return res.status(200).json({
      message: "Admin access granted",
      access: "ADMIN",
    });
  }
);

export default router;
