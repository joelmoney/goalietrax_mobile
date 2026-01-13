/*
  # Add 'miss' option to shots result column

  1. Changes
    - Update shots table result column to allow 'save', 'goal', or 'miss'
  
  2. Notes
    - Miss shots are shots that went wide/high and didn't reach the goalie
    - These don't count towards shots faced for save percentage calculation
*/

-- Update the check constraint on shots.result to include 'miss'
DO $$ 
BEGIN
  -- Drop the existing constraint if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.constraint_column_usage 
    WHERE table_name = 'shots' AND constraint_name LIKE '%result%check%'
  ) THEN
    ALTER TABLE shots DROP CONSTRAINT IF EXISTS shots_result_check;
  END IF;

  -- Add the new constraint
  ALTER TABLE shots ADD CONSTRAINT shots_result_check 
    CHECK (result = ANY (ARRAY['save'::text, 'goal'::text, 'miss'::text]));
END $$;
