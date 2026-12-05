-- Run once after the Helpi schema parts in a new Supabase project.
-- Existing databases should use `npm run db:setup` to apply the Prisma migration.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "User"
    WHERE "role" = 'ADMIN'
    GROUP BY "role"
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Multiple administrator accounts already exist; retain one admin before applying this constraint.';
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "User_single_admin_key"
ON "User" ("role")
WHERE "role" = 'ADMIN';
