require("dotenv").config();

const crypto = require("crypto");
const http = require("http");

const body = Buffer.from(JSON.stringify({
  id: "evt_fincore_demo_001",
  type: "payment.succeeded",
  data: {
    paymentId: "pay_demo_001",
    amount: "125.00",
    currency: "INR"
  }
}));

const signature = crypto
  .createHmac("sha256", process.env.PAYMENT_WEBHOOK_SECRET)
  .update(body)
  .digest("hex") + "invalid";

const request = http.request({
  hostname: "127.0.0.1",
  port: 5000,
  path: "/api/webhooks/sandbox",
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-Payment-Signature": "sha256=" + signature,
    "Content-Length": body.length
  }
}, response => {
  let result = "";
  response.on("data", chunk => result += chunk);
  response.on("end", () => {
    console.log("HTTP status:", response.statusCode);
    console.log("Response:", result);
  });
});

request.on("error", error => console.log("Request error:", error.message));
request.end(body);

