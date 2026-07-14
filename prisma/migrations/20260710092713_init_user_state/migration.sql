-- CreateTable
CREATE TABLE "UserState" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL DEFAULT 'Jenny',
    "isClaimed" BOOLEAN NOT NULL DEFAULT false,
    "claimedGift" TEXT,
    "claimedAt" TIMESTAMP(3),
    "podNumber" INTEGER,

    CONSTRAINT "UserState_pkey" PRIMARY KEY ("id")
);
