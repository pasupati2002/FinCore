
import { Router, Response } from "express";
import { z } from "zod";
import { authenticateToken, AuthRequest } from "../middleware/auth";
import {
  createTransfer,
  TransferError,
} from "../services/transfer";

const router = Router();

const transferSchema = z.object({
  sourceWalletId: z.string().uuid(),
  destinationWalletId: z.string().uuid(),
  amount: z.string().regex(/^\d{1,16}(\.\d{1,2})?$/),
});

router.post(
  "/",
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const parsed = transferSchema.safeParse(req.body);

      if (!parsed.success) {
        return res.status(400).json({
          error: "Invalid transfer request",
          details: parsed.error.flatten(),
        });
      }

      const idempotencyKey = req.header("Idempotency-Key");

      if (
        !idempotencyKey ||
        idempotencyKey.trim().length < 8 ||
        idempotencyKey.length > 128
      ) {
        return res.status(400).json({
          error: "A valid Idempotency-Key header is required",
        });
      }

      if (!req.user?.userId) {
        return res.status(401).json({
          error: "Authentication required",
        });
      }

      const result = await createTransfer({
        ...parsed.data,
        createdById: req.user.userId,
        idempotencyKey: idempotencyKey.trim(),
      });

      return res.status(result.duplicate ? 200 : 201).json({
        message: result.duplicate
          ? "Duplicate request: existing transfer returned"
          : "Transfer completed successfully",
        duplicate: result.duplicate,
        data: result.transfer,
      });
    } catch (error) {
      if (error instanceof TransferError) {
        return res.status(error.statusCode).json({
          error: error.message,
        });
      }

      console.error("Transfer processing error:", error);

      return res.status(500).json({
        error: "Transfer could not be completed",
      });
    }
  }
);

export default router;
