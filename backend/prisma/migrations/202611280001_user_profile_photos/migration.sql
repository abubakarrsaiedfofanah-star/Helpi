CREATE TABLE "UserProfilePhoto" (
    "userId" TEXT NOT NULL,
    "imageData" BYTEA NOT NULL,
    "mimeType" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "UserProfilePhoto_pkey" PRIMARY KEY ("userId"),
    CONSTRAINT "UserProfilePhoto_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

ALTER TABLE "UserProfilePhoto" ENABLE ROW LEVEL SECURITY;
