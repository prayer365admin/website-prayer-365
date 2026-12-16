-- Deleting a general prayer position is now a real capability: the controller
-- closes the gap in the cycle. Insert the catalogue row and wire it to the
-- roles that already manage general prayers.
INSERT INTO "permission" ("id", "subject", "scope", "actions")
SELECT '019b0c5e-9d3a-7000-8000-000000000013', 'prayer_general_prayer', 'ANY', 'delete'
WHERE NOT EXISTS (
  SELECT 1 FROM "permission"
  WHERE "subject" = 'prayer_general_prayer' AND "scope" = 'ANY' AND "actions" = 'delete'
);

INSERT INTO "_role_permission" ("A", "B")
SELECT p."id", r."id"
FROM "permission" p
CROSS JOIN "role" r
WHERE p."subject" = 'prayer_general_prayer'
  AND p."scope" = 'ANY'
  AND p."actions" = 'delete'
  AND r."name" IN ('administrator', 'prayer_global_admin')
ON CONFLICT ("A", "B") DO NOTHING;
