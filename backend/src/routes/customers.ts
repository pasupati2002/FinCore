
import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import prisma from "../database";

const router = Router();

const registrationSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2).max(100),
});

router.post("/register", async (req, res) => {
  try {
    const parsed = registrationSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid registration details",
        details: parsed.error.issues,
      });
    }

    const { email, password, fullName } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return res.status(409).json({
        error: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashedPassword,
        fullName,
        customer: {
          create: {
            kycStatus: "PENDING",
          },
        },
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        createdAt: true,
        customer: {
          select: {
            id: true,
            kycStatus: true,
          },
        },
      },
    });

    return res.status(201).json({
      message: "Customer registered successfully",
      customer: user,
    });
  } catch (error) {
    console.error("Customer registration failed:", error);

    return res.status(500).json({
      error: "Registration failed",
    });
  }
});

export default router;
