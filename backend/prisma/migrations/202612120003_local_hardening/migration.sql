-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "factorVersion" TEXT;

-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "held" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "previousId" TEXT,
ADD COLUMN     "retainUntil" TIMESTAMP(3),
ADD COLUMN     "scanAfter" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "scanState" TEXT NOT NULL DEFAULT 'QUARANTINED',
ADD COLUMN     "scannedAt" TIMESTAMP(3),
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "AdminFactor" (
    "userId" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "encryptedSeed" TEXT NOT NULL,
    "recoveryHashes" TEXT[],
    "lastStep" INTEGER NOT NULL DEFAULT -1,
    "enrolledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminFactor_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "MailJob" (
    "id" TEXT NOT NULL,
    "payload" TEXT,
    "state" TEXT NOT NULL DEFAULT 'QUEUED',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "dueAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MailJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminFactor_version_key" ON "AdminFactor"("version");

-- CreateIndex
CREATE INDEX "MailJob_state_dueAt_idx" ON "MailJob"("state", "dueAt");

-- CreateIndex
CREATE UNIQUE INDEX "Document_previousId_key" ON "Document"("previousId");

-- CreateIndex
CREATE INDEX "Document_scanState_scanAfter_idx" ON "Document"("scanState", "scanAfter");

-- CreateIndex
CREATE INDEX "Document_caseId_createdAt_idx" ON "Document"("caseId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_action_createdAt_idx" ON "AuditLog"("action", "createdAt");

-- AddForeignKey
ALTER TABLE "AdminFactor" ADD CONSTRAINT "AdminFactor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_previousId_fkey" FOREIGN KEY ("previousId") REFERENCES "Document"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
