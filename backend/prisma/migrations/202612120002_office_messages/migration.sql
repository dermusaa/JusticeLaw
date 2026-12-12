CREATE TABLE "OfficeMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "participantId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "senderId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "OfficeMessage_participantId_createdAt_id_idx" ON "OfficeMessage"("participantId", "createdAt", "id");
CREATE INDEX "OfficeMessage_senderId_idx" ON "OfficeMessage"("senderId");
