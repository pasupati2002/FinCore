
import { Router } from "express";
import prisma from "../database";
import { authenticateToken, AuthRequest } from "../middleware/auth";

const router = Router();

// Get the authenticated customer's own profile
router.get(
  "/me",
  (req, res, next) => {
    authenticateToken(req as AuthRequest, res, next);
  },
  async (req, res) => {
    try {
      const authenticatedReq = req as AuthRequest;
      const userId = authenticatedReq.user!.userId;

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isActive: true,
          createdAt: true,
          customer: {
            select: {
              id: true,
              phone: true,
              address: true,
              kycStatus: true,
            },
          },
        },
      });

      if (!user) {
        return res.status(404).json({
          error: "Customer profile not found",
        });
      }

      return res.status(200).json({
        message: "Customer profile retrieved successfully",
        profile: user,
      });
    } catch (error) {
      console.error("Profile retrieval failed:", error);

      return res.status(500).json({
        error: "Unable to retrieve customer profile",
      });
    }
  }
);

export default router;
