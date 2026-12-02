import { describe, it, expect, afterEach } from "@jest/globals";
import { createHmac } from "crypto";
import { verifyWebhookSignature } from "../src/services/webhook";

const testSecret = "fincore-sandbox-test-secret-123456789";

function createSignature(body: Buffer): string {
  return createHmac("sha256", testSecret)
    .update(body)
    .digest("hex");
}

describe("Webhook signature verification", () => {
  const originalSecret = process.env.PAYMENT_WEBHOOK_SECRET;

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.PAYMENT_WEBHOOK_SECRET;
    } else {
      process.env.PAYMENT_WEBHOOK_SECRET = originalSecret;
    }
  });

  it("accepts a valid HMAC-SHA256 signature", () => {
    process.env.PAYMENT_WEBHOOK_SECRET = testSecret;

    const body = Buffer.from(
      JSON.stringify({ id: "evt_test_001", type: "payment.succeeded" })
    );

    const signature = createSignature(body);

    expect(verifyWebhookSignature(body, signature)).toBe(true);
  });

  it("accepts a valid signature with the sha256 prefix", () => {
    process.env.PAYMENT_WEBHOOK_SECRET = testSecret;

    const body = Buffer.from('{"id":"evt_test_002"}');
    const signature = `sha256=${createSignature(body)}`;

    expect(verifyWebhookSignature(body, signature)).toBe(true);
  });

  it("rejects an incorrect signature", () => {
    process.env.PAYMENT_WEBHOOK_SECRET = testSecret;

    const body = Buffer.from('{"id":"evt_test_003"}');

    expect(verifyWebhookSignature(body, "a".repeat(64))).toBe(false);
  });

  it("rejects a missing signature", () => {
    process.env.PAYMENT_WEBHOOK_SECRET = testSecret;

    expect(
      verifyWebhookSignature(Buffer.from("{}"), undefined)
    ).toBe(false);
  });

  it("rejects a missing secret", () => {
    delete process.env.PAYMENT_WEBHOOK_SECRET;

    expect(
      verifyWebhookSignature(Buffer.from("{}"), "a".repeat(64))
    ).toBe(false);
  });

  it("rejects a malformed signature", () => {
    process.env.PAYMENT_WEBHOOK_SECRET = testSecret;

    expect(
      verifyWebhookSignature(Buffer.from("{}"), "not-a-valid-signature")
    ).toBe(false);
  });
});
