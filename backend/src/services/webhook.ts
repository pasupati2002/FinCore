import { createHmac, timingSafeEqual } from "crypto";

export function verifyWebhookSignature(
  rawBody: Buffer,
  signature: string | undefined
): boolean {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;

  if (!secret || !signature) {
    return false;
  }

  const normalizedSignature = signature.startsWith("sha256=")
    ? signature.slice(7)
    : signature;

  if (!/^[a-fA-F0-9]{64}$/.test(normalizedSignature)) {
    return false;
  }

  const expectedSignature = createHmac("sha256", secret)
    .update(rawBody)
    .digest();

  const receivedSignature = Buffer.from(normalizedSignature, "hex");

  return timingSafeEqual(expectedSignature, receivedSignature);
}
