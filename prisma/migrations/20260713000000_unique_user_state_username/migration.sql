-- Prevent concurrent initialization from creating more than one state row for Jenny.
-- If an older race created duplicates, keep the claimed/latest row for each username.
WITH ranked_states AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (
      PARTITION BY "username"
      ORDER BY "isClaimed" DESC, "claimedAt" DESC NULLS LAST, "id"
    ) AS row_number
  FROM "UserState"
)
DELETE FROM "UserState"
USING ranked_states
WHERE "UserState"."id" = ranked_states."id"
  AND ranked_states.row_number > 1;

CREATE UNIQUE INDEX "UserState_username_key" ON "UserState"("username");
