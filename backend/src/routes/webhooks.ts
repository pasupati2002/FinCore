import express, { Router, Request, Response } from "express";
import prisma from "../database";
import { verifyWebhookSignature } from "../services/webhook";

const router = Router();

router.post(
  "/sandbox",
  express.raw({ type: "application/json", limit: "1mb" }),
  async (req: Request, res: Response) => {
    try {
      if (!Buffer.isBuffer(req.body)) {
        return res.status(400).json({
          error: "Expected a raw JSON request body",
        });
      }

      const signature = req.header("X-Payment-Signature");

      if (!verifyWebhookSignature(req.body, signature)) {
        return res.status(401).json({
          error: "Invalid webhook signature",
        });
      }

      let event: Record<string, unknown>;

      try {
        const parsed: unknown = JSON.parse(req.body.toString("utf8"));

        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
          return res.status(400).json({ error: "Invalid event payload" });
        }

        event = parsed as Record<string, unknown>;
      } catch {
        return res.status(400).json({ error: "Invalid JSON payload" });
      }

      if (
        typeof event.id !== "string" ||
        !event.id.trim() ||
        typeof event.type !== "string" ||
        !event.type.trim()
      ) {
        return res.status(400).json({
          error: "Event id and type are required",
        });
      }

      if (event.type !== "payment.succeeded" && event.type !== "payment.failed") {
        return res.status(400).json({
          error: "Unsupported sandbox payment event type",
        });
      }

      if (
        typeof event.data !== "object" ||
        event.data === null ||
        Array.isArray(event.data)
      ) {
        return res.status(400).json({
          error: "Payment data is required",
        });
      }

      const payment = event.data as Record<string, unknown>;

      if (
        typeof payment.paymentId !== "string" ||
        !payment.paymentId.trim() ||
        typeof payment.amount !== "string" ||
        !/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(payment.amount) ||
        Number(payment.amount) <= 0 ||
        typeof payment.currency !== "string" ||
        !/^[A-Z]{3}$/.test(payment.currency)
      ) {
        return res.status(400).json({
          error: "Valid paymentId, positive amount, and three-letter currency are required",
        });
      }

      const provider = "SANDBOX";

      const existing = await prisma.webhookEvent.findUnique({
        where: {
          provider_providerEventId: {
            provider,
            providerEventId: event.id,
          },
        },
      });

      if (existing) {
        return res.status(200).json({
          message: "Duplicate webhook event ignored",
          duplicate: true,
          eventId: existing.id,
          status: existing.status,
        });
      }

      const succeeded = event.type === "payment.succeeded";
      const message = succeeded
        ? `Sandbox payment ${payment.paymentId} succeeded: ${payment.currency} ${payment.amount}`
        : `Sandbox payment ${payment.paymentId} failed: ${payment.currency} ${payment.amount}`;

      try {
        const processedEvent = await prisma.$transaction(async (tx) => {
          const savedEvent = await tx.webhookEvent.create({
            data: {
              provider,
              providerEventId: event.id as string,
              eventType: event.type as string,
              payload: event as any,
              signatureVerified: true,
              status: "PROCESSING",
            },
          });

          await tx.notification.create({
            data: {
              webhookEventId: savedEvent.id,
              channel: "IN_APP",
              recipient: `sandbox-payment:${payment.paymentId}`,
              message,
              status: "PENDING",
            },
          });

          return tx.webhookEvent.update({
            where: { id: savedEvent.id },
            data: {
              status: "PROCESSED",
              processedAt: new Date(),
            },
          });
        });

        return res.status(202).json({
          message: "Sandbox payment event processed",
          duplicate: false,
          eventId: processedEvent.id,
          paymentStatus: succeeded ? "SUCCEEDED" : "FAILED",
          notification: "PENDING",
          status: processedEvent.status,
        });
      } catch (error: unknown) {
        if (
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === "P2002"
        ) {
          const duplicate = await prisma.webhookEvent.findUnique({
            where: {
              provider_providerEventId: {
                provider,
                providerEventId: event.id,
              },
            },
          });

          return res.status(200).json({
            message: "Duplicate webhook event ignored",
            duplicate: true,
            eventId: duplicate?.id,
            status: duplicate?.status,
          });
        }

        throw error;
      }
    } catch (error) {
      console.error("Webhook processing error:", error);

      return res.status(500).json({
        error: "Webhook could not be processed",
      });
    }
  }
);

export default router;
