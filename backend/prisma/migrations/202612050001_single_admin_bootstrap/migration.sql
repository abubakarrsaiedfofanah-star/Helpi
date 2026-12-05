-- Allow no more than one administrator account in the database.
-- Refuse to apply automatically if existing data already violates the rule.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "User"
    WHERE "role" = 'ADMIN'
    GROUP BY "role"
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Multiple administrator accounts already exist; retain one admin before applying this migration.';
  END IF;
END $$;

CREATE UNIQUE INDEX "User_single_admin_key"
ON "User" ("role")
WHERE "role" = 'ADMIN';
