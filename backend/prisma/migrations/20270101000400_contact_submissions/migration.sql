CREATE TYPE "ContactNotification" AS ENUM ('accepted', 'failed', 'disabled');

CREATE TABLE "ContactSubmission" (
    "id" UUID NOT NULL,
    "messageId" TEXT NOT NULL,
    "notification" "ContactNotification",
    CONSTRAINT "ContactSubmission_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ContactSubmission_messageId_key" ON "ContactSubmission"("messageId");

ALTER TABLE "ContactSubmission" ADD CONSTRAINT "ContactSubmission_messageId_fkey"
    FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;
