-- Add clientId field to Message model for client-side deduplication
ALTER TABLE "Message" ADD COLUMN "clientId" TEXT;

-- Add unique constraint on clientId
CREATE UNIQUE INDEX "Message_clientId_key" ON "Message"("clientId");
