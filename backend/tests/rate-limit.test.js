const { readLimiter, markReadLimiter, sendLimiter } = require("../src/routes/messageRoutes");

// Note: These are unit tests for the rate limit configuration
// Integration tests would require spinning up the full server

describe("Message Rate Limit Configuration", () => {
  describe("Read Limiter", () => {
    it("should have 120 requests per minute window", () => {
      expect(readLimiter.windowMs).toBe(60 * 1000);
      expect(readLimiter.max).toBe(120);
    });
  });

  describe("Mark-Read Limiter", () => {
    it("should have 60 requests per minute window", () => {
      expect(markReadLimiter.windowMs).toBe(60 * 1000);
      expect(markReadLimiter.max).toBe(60);
    });
  });

  describe("Send Limiter", () => {
    it("should have 30 requests per minute window", () => {
      expect(sendLimiter.windowMs).toBe(60 * 1000);
      expect(sendLimiter.max).toBe(30);
    });
  });
});

