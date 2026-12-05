-- Central general prayers shipped after some deployments were seeded, so their
-- catalogue rows can be absent. Without them the menu entry is hidden and the
-- API answers 403 for every role, super admin included. Insert the rows, then
-- wire the two roles the seed matrix grants them to.
INSERT INTO "permission" ("id", "subject", "scope", "actions")
SELECT v.id, 'prayer_general_prayer', 'ANY', v.actions
FROM (
  VALUES
    ('019b0c5e-9d3a-7000-8000-000000000010', 'read'),
    ('019b0c5e-9d3a-7000-8000-000000000011', 'create'),
    ('019b0c5e-9d3a-7000-8000-000000000012', 'update')
) AS v(id, actions)
WHERE NOT EXISTS (
  SELECT 1
  FROM "permission"
  WHERE "subject" = 'prayer_general_prayer'
    AND "scope" = 'ANY'
    AND "actions" = v.actions
);

INSERT INTO "_role_permission" ("A", "B")
SELECT p."id", r."id"
FROM "permission" p
CROSS JOIN "role" r
WHERE p."subject" = 'prayer_general_prayer'
  AND p."scope" = 'ANY'
  AND r."name" IN ('administrator', 'prayer_global_admin')
ON CONFLICT ("A", "B") DO NOTHING;
