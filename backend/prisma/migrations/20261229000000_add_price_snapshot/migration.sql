ALTER TABLE "Booking" ADD COLUMN "pricePerDayAtBooking" INTEGER;

UPDATE "Booking"
SET "pricePerDayAtBooking" =
  "totalPrice" / CEIL(EXTRACT(EPOCH FROM ("endDate" - "startDate")) / 86400);

ALTER TABLE "Booking" ALTER COLUMN "pricePerDayAtBooking" SET NOT NULL;

CREATE INDEX "Booking_listingId_status_startDate_idx"
  ON "Booking" ("listingId", "status", "startDate");
