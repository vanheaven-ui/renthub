const { checkSocketRateLimit, socketSendCounts } = require("../src/socket");

describe("Socket.io Rate Limiting", () => {
  beforeEach(() => {
    // Clear the rate limit map before each test
    socketSendCounts.clear();
  });

  describe("checkSocketRateLimit", () => {
    it("should allow first 30 sends within 1 minute", () => {
      const userId = "test-user-1";
      
      for (let i = 0; i < 30; i++) {
        expect(checkSocketRateLimit(userId)).toBe(true);
      }
    });

    it("should block the 31st send", () => {
      const userId = "test-user-2";
      
      for (let i = 0; i < 30; i++) {
        checkSocketRateLimit(userId);
      }
      
      expect(checkSocketRateLimit(userId)).toBe(false);
    });

    it("should reset after window expires", () => {
      const userId = "test-user-3";
      
      // Fill the limit
      for (let i = 0; i < 30; i++) {
        checkSocketRateLimit(userId);
      }
      
      expect(checkSocketRateLimit(userId)).toBe(false);
      
      // Manually expire the window (this would happen automatically over time)
      const now = Date.now();
      const windowMs = 60 * 1000;
      const userLimit = socketSendCounts.get(userId);
      if (userLimit) {
        userLimit.resetTime = now - windowMs - 1000;
      }
      
      // Should now allow a new request
      expect(checkSocketRateLimit(userId)).toBe(true);
    });

    it("should track limits per user independently", () => {
      const user1 = "test-user-4";
      const user2 = "test-user-5";
      
      // User 1 uses 30 requests
      for (let i = 0; i < 30; i++) {
        checkSocketRateLimit(user1);
      }
      
      // User 1 should be blocked
      expect(checkSocketRateLimit(user1)).toBe(false);
      
      // User 2 should still be allowed
      expect(checkSocketRateLimit(user2)).toBe(true);
    });
  });
});
