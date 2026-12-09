CREATE TABLE IF NOT EXISTS "SiteContent" (
    "collection" TEXT NOT NULL,
    "id" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    CONSTRAINT "SiteContent_pkey" PRIMARY KEY ("collection", "id")
);
