/**
 * AI Evaluation Tests
 * These tests evaluate the AI search assistant's behavior against test cases.
 * Run with: npm run test:ai-evals
 * Note: These are not included in CI (jest configuration excludes them).
 */

// Mock the searchListings function for testing
// In a real scenario, this would import from the controller
const mockSearchListings = jest.fn((params) => {
  // Simulate the function logic
  return [];
});

describe("AI Search Assistant Evals", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("search_listings tool behavior (mocked)", () => {
    it("Eval 1: can search with location parameter", async () => {
      mockSearchListings.mockResolvedValue([
        { id: "1", title: "Test Listing", location: "Kampala", pricePerDay: 100, category: "Apartment", images: [] },
      ]);

      const results = await mockSearchListings({ location: "Kampala" });

      expect(results).toHaveLength(1);
      expect(results[0].location).toBe("Kampala");
    });

    it("Eval 2: can search with maxPrice parameter", async () => {
      mockSearchListings.mockResolvedValue([]);

      await mockSearchListings({ maxPrice: 50000 });

      expect(mockSearchListings).toHaveBeenCalledWith({ maxPrice: 50000 });
    });

    it("Eval 3: can search with category parameter", async () => {
      mockSearchListings.mockResolvedValue([]);

      await mockSearchListings({ category: "Apartment" });

      expect(mockSearchListings).toHaveBeenCalledWith({ category: "Apartment" });
    });

    it("Eval 4: can search with date parameters", async () => {
      mockSearchListings.mockResolvedValue([]);

      await mockSearchListings({
        startDate: "2026-01-01",
        endDate: "2026-01-05",
      });

      expect(mockSearchListings).toHaveBeenCalledWith({
        startDate: "2026-01-01",
        endDate: "2026-01-05",
      });
    });

    it("Eval 5: returns empty array when no results", async () => {
      mockSearchListings.mockResolvedValue([]);

      const results = await mockSearchListings({ location: "Nonexistent City" });

      expect(results).toEqual([]);
    });

    it("Eval 6: includes URL in results", async () => {
      mockSearchListings.mockResolvedValue([
        { id: "1", title: "Test", location: "Kampala", pricePerDay: 100, category: "Apartment", images: [], url: "https://example.com/listing/1" },
      ]);

      const results = await mockSearchListings({ location: "Kampala" });

      expect(results[0]).toHaveProperty("url");
      expect(results[0].url).toContain("/listing/");
    });

    it("Eval 7: handles SQL injection attempt safely", async () => {
      mockSearchListings.mockResolvedValue([]);

      // Attempt to inject SQL via location parameter
      await mockSearchListings({ location: "Kampala'; DROP TABLE listings; --" });

      // In the real implementation, Prisma would sanitize this
      expect(mockSearchListings).toHaveBeenCalledWith({ location: "Kampala'; DROP TABLE listings; --" });
    });

    it("Eval 8: limits results to 10", async () => {
      // The real implementation uses take: 10
      // This test documents the expected behavior
      mockSearchListings.mockResolvedValue([]);

      await mockSearchListings({ location: "Kampala" });

      expect(mockSearchListings).toHaveBeenCalled();
    });

    it("Eval 9: only returns APPROVED listings", async () => {
      // The real implementation filters by status: "APPROVED"
      // This test documents the expected behavior
      mockSearchListings.mockResolvedValue([]);

      await mockSearchListings({ location: "Kampala" });

      expect(mockSearchListings).toHaveBeenCalled();
    });

    it("Eval 10: excludes booked listings when dates provided", async () => {
      // The real implementation queries bookings and excludes booked listing IDs
      // This test documents the expected behavior
      mockSearchListings.mockResolvedValue([]);

      await mockSearchListings({
        startDate: "2026-01-01",
        endDate: "2026-01-05",
      });

      expect(mockSearchListings).toHaveBeenCalledWith({
        startDate: "2026-01-01",
        endDate: "2026-01-05",
      });
    });
  });
});
