const request = require("supertest");
const { app } = require("../src/app");
const { prisma } = require("../src/lib/prisma");
const { generateToken } = require("../src/lib/jwt");

describe("Unread Counts", () => {
  let authToken;
  let testUserId;
  let testBookingId;
  let otherUserId;

  beforeAll(async () => {
    // Create test users
    const user1 = await prisma.user.create({
      data: {
        email: "unread@test.com",
        password: "hashedpassword",
        name: "Unread User",
      },
    });
    testUserId = user1.id;

    const user2 = await prisma.user.create({
      data: {
        email: "unread2@test.com",
        password: "hashedpassword",
        name: "Unread User 2",
      },
    });
    otherUserId = user2.id;

    authToken = generateToken(user1.id);

    // Create test booking with required fields
    const booking = await prisma.booking.create({
      data: {
        ownerId: user1.id,
        renterId: user2.id,
        listingId: "test-listing-id",
        startDate: new Date(),
        endDate: new Date(Date.now() + 86400000),
        status: "CONFIRMED",
        totalPrice: 100,
        pricePerDayAtBooking: 50,
      },
    });
    testBookingId = booking.id;
  });

  afterAll(async () => {
    await prisma.message.deleteMany({ where: { bookingId: testBookingId } });
    await prisma.booking.delete({ where: { id: testBookingId } });
    await prisma.user.deleteMany({ where: { id: { in: [testUserId, otherUserId] } } });
  });

  describe("Batch Unread Counts", () => {
    it("should return zero unread counts for new booking", async () => {
      const response = await request(app)
        .post("/api/bookings/unread/batch")
        .set("Cookie", `token=${authToken}`)
        .send({ bookingIds: [testBookingId] })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body[0].bookingId).toBe(testBookingId);
      expect(response.body[0].unreadCount).toBe(0);
    });

    it("should count unread messages correctly", async () => {
      // Create 3 unread messages from other user to test user
      await prisma.message.createMany({
        data: [
          {
            bookingId: testBookingId,
            senderId: otherUserId,
            receiverId: testUserId,
            content: "Unread message 1",
            read: false,
          },
          {
            bookingId: testBookingId,
            senderId: otherUserId,
            receiverId: testUserId,
            content: "Unread message 2",
            read: false,
          },
          {
            bookingId: testBookingId,
            senderId: otherUserId,
            receiverId: testUserId,
            content: "Unread message 3",
            read: false,
          },
        ],
      });

      const response = await request(app)
        .post("/api/bookings/unread/batch")
        .set("Cookie", `token=${authToken}`)
        .send({ bookingIds: [testBookingId] })
        .expect(200);

      expect(response.body[0].unreadCount).toBe(3);
    });

    it("should not count read messages", async () => {
      // Mark all messages as read
      await prisma.message.updateMany({
        where: { bookingId: testBookingId, receiverId: testUserId },
        data: { read: true, readAt: new Date() },
      });

      const response = await request(app)
        .post("/api/bookings/unread/batch")
        .set("Cookie", `token=${authToken}`)
        .send({ bookingIds: [testBookingId] })
        .expect(200);

      expect(response.body[0].unreadCount).toBe(0);
    });

    it("should not count own messages", async () => {
      // Create a message from test user to other user
      await prisma.message.create({
        data: {
          bookingId: testBookingId,
          senderId: testUserId,
          receiverId: otherUserId,
          content: "My own message",
          read: false,
        },
      });

      const response = await request(app)
        .post("/api/bookings/unread/batch")
        .set("Cookie", `token=${authToken}`)
        .send({ bookingIds: [testBookingId] })
        .expect(200);

      // Should still be 0 because we only count messages where we are the receiver
      expect(response.body[0].unreadCount).toBe(0);
    });
  });

  describe("Mark as Read", () => {
    beforeEach(async () => {
      // Create unread messages
      await prisma.message.createMany({
        data: [
          {
            bookingId: testBookingId,
            senderId: otherUserId,
            receiverId: testUserId,
            content: "Unread 1",
            read: false,
          },
          {
            bookingId: testBookingId,
            senderId: otherUserId,
            receiverId: testUserId,
            content: "Unread 2",
            read: false,
          },
        ],
      });
    });

    it("should mark all messages as read for the booking", async () => {
      const response = await request(app)
        .patch(`/api/bookings/${testBookingId}/messages/read`)
        .set("Cookie", `token=${authToken}`)
        .set("X-CSRF-Token", "test-csrf-token")
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify messages are marked as read
      const messages = await prisma.message.findMany({
        where: { bookingId: testBookingId, receiverId: testUserId },
      });

      messages.forEach((msg) => {
        expect(msg.read).toBe(true);
        expect(msg.readAt).not.toBeNull();
      });
    });

    it("should update unread count after marking as read", async () => {
      // First, verify we have unread messages
      const beforeResponse = await request(app)
        .post("/api/bookings/unread/batch")
        .set("Cookie", `token=${authToken}`)
        .send({ bookingIds: [testBookingId] })
        .expect(200);

      expect(beforeResponse.body[0].unreadCount).toBeGreaterThan(0);

      // Mark as read
      await request(app)
        .patch(`/api/bookings/${testBookingId}/messages/read`)
        .set("Cookie", `token=${authToken}`)
        .set("X-CSRF-Token", "test-csrf-token")
        .expect(200);

      // Verify unread count is now 0
      const afterResponse = await request(app)
        .post("/api/bookings/unread/batch")
        .set("Cookie", `token=${authToken}`)
        .send({ bookingIds: [testBookingId] })
        .expect(200);

      expect(afterResponse.body[0].unreadCount).toBe(0);
    });
  });
});
