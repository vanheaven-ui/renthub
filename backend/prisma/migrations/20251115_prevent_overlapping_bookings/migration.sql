-- Enable btree_gist extension for EXCLUDE constraints
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Add EXCLUDE constraint to prevent overlapping bookings for the same listing
-- Only applies to active bookings (PENDING or CONFIRMED)
ALTER TABLE "Booking"
ADD CONSTRAINT no_overlapping_bookings
EXCLUDE USING gist (
  "listingId" WITH =,
  tsrange("startDate", "endDate") WITH &&
)
WHERE (status IN ('PENDING', 'CONFIRMED'));
