-- Role deletion is a real catalogue capability: `prayer_role:delete`. The seed
-- row may be missing on deployments that predate it, so insert it here and wire
-- it to the super admin role only (custom roles must grant it explicitly).
INSERT INTO "permission" ("id", "subject", "scope", "actions")
SELECT '019b0c5e-9d3a-7000-8000-000000000003', 'prayer_role', 'ANY', 'delete'
WHERE NOT EXISTS (
  SELECT 1
  FROM "permission"
  WHERE "subject" = 'prayer_role' AND "scope" = 'ANY' AND "actions" = 'delete'
);

INSERT INTO "_role_permission" ("A", "B")
SELECT p."id", r."id"
FROM "permission" p
CROSS JOIN "role" r
WHERE p."subject" = 'prayer_role'
  AND p."scope" = 'ANY'
  AND p."actions" = 'delete'
  AND r."name" = 'administrator'
ON CONFLICT ("A", "B") DO NOTHING;
