import { Router, Response } from "express";
import prisma from "../database";
import { authenticateToken, AuthRequest } from "../middleware/auth";

const router = Router();

router.get(
  "/",
  (req, res, next) => {
    authenticateToken(req as AuthRequest, res, next);
  },
  async (req, res: Response) => {
    try {
      const userId = (req as AuthRequest).user!.userId;

      const wallets = await prisma.wallet.findMany({
        where: { userId },
        select: {
          id: true,
          walletNumber: true,
          currency: true,
          balance: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      });

      return res.status(200).json({ wallets });
    } catch (error) {
      console.error("Wallet retrieval failed:", error);
      return res.status(500).json({
        error: "Unable to retrieve wallets",
      });
    }
  }
);

export default router;
