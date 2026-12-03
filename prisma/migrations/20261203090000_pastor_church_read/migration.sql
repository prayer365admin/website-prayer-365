-- P365-ACCESS-01: a pastor must be able to read the assigned church.
-- The catalogue row is normally present from the seed; create it when the
-- deployment predates the row, then wire exactly the one missing grant.
INSERT INTO "permission" ("id", "subject", "scope", "actions")
SELECT '019b0c5e-9d3a-7000-8000-000000000001', 'prayer_church', 'ANY', 'read'
WHERE NOT EXISTS (
  SELECT 1
  FROM "permission"
  WHERE "subject" = 'prayer_church' AND "scope" = 'ANY' AND "actions" = 'read'
);

INSERT INTO "_role_permission" ("A", "B")
SELECT p."id", r."id"
FROM "permission" p
CROSS JOIN "role" r
WHERE p."subject" = 'prayer_church'
  AND p."scope" = 'ANY'
  AND p."actions" = 'read'
  AND r."name" = 'prayer_pastor'
ON CONFLICT ("A", "B") DO NOTHING;
