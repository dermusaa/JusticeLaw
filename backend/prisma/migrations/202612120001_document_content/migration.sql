ALTER TABLE "Document" ADD COLUMN "content" BYTEA;
CREATE INDEX "Conversation_lawyerId_createdAt_idx" ON "Conversation"("lawyerId", "createdAt");
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");
CREATE INDEX "ConsultationRequest_email_createdAt_idx" ON "ConsultationRequest"("email", "createdAt");
CREATE INDEX "Appointment_clientId_startsAt_idx" ON "Appointment"("clientId", "startsAt");
