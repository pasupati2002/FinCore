
import { describe, test, expect, afterAll } from "@jest/globals";
import request from "supertest";
import app from "../src/app";
import prisma from "../src/database";

describe("FinCore Authentication and Authorization", () => {
  const testEmail = `jest-${Date.now()}@fincore.local`;
  const testPassword = "TestCustomer2026!";

  let token = "";

  afterAll(async () => {
    const user = await prisma.user.findUnique({
      where: { email: testEmail },
      select: { id: true },
    });

    if (user) {
      await prisma.customerProfile.deleteMany({
        where: { userId: user.id },
      });

      await prisma.user.delete({
        where: { id: user.id },
      });
    }

    await prisma.$disconnect();
  });

  test("GET /health returns healthy status", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("healthy");
  });

  test("rejects invalid registration details", async () => {
    const response = await request(app)
      .post("/api/customers/register")
      .send({
        email: "invalid-email",
        password: "123",
        fullName: "Test User",
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid registration details");
  });

  test("registers a customer and creates a profile", async () => {
    const response = await request(app)
      .post("/api/customers/register")
      .send({
        email: testEmail,
        password: testPassword,
        fullName: "Jest Test Customer",
      });

    expect(response.status).toBe(201);
    expect(response.body.customer.email).toBe(testEmail);
    expect(response.body.customer.customer.kycStatus).toBe("PENDING");
    expect(response.body.customer.customer.id).toBeDefined();
  });

  test("rejects duplicate customer registration", async () => {
    const response = await request(app)
      .post("/api/customers/register")
      .send({
        email: testEmail,
        password: testPassword,
        fullName: "Duplicate Customer",
      });

    expect(response.status).toBe(409);
    expect(response.body.error).toBe("Email already registered");
  });

  test("logs in and returns a JWT", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: testEmail,
        password: testPassword,
      });

    expect(response.status).toBe(200);
    expect(response.body.token).toBeDefined();

    token = response.body.token;
  });

  test("rejects incorrect login password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: testEmail,
        password: "WrongPassword123!",
      });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Invalid email or password");
  });

  test("rejects profile access without a token", async () => {
    const response = await request(app).get("/api/profile/me");

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Authentication token required");
  });

  test("rejects an invalid JWT", async () => {
    const response = await request(app)
      .get("/api/profile/me")
      .set("Authorization", "Bearer invalid.fake.token");

    expect(response.status).toBe(401);
    expect(response.body.error).toBe(
      "Invalid or expired authentication token"
    );
  });

  test("returns the authenticated customer's own profile", async () => {
    const response = await request(app)
      .get("/api/profile/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.profile.email).toBe(testEmail);
    expect(response.body.profile.customer.kycStatus).toBe("PENDING");
  });

  test("blocks CUSTOMER access to ADMIN endpoint", async () => {
    const response = await request(app)
      .get("/api/auth/admin")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body.error).toBe(
      "You do not have permission to access this resource"
    );
  });
});
