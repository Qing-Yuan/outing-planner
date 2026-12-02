-- CreateTable
CREATE TABLE "FailedJoinAttempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "ip" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "FailedJoinAttempt_userId_createdAt_idx" ON "FailedJoinAttempt"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "FailedJoinAttempt_ip_createdAt_idx" ON "FailedJoinAttempt"("ip", "createdAt");

-- CreateIndex
CREATE INDEX "FailedJoinAttempt_createdAt_idx" ON "FailedJoinAttempt"("createdAt");
