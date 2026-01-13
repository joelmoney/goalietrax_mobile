/*
  # Add missing columns to practice_shots table

  1. Changes
    - Add `x_position` column (real type, mirrors shots table)
    - Add `y_position` column (real type, mirrors shots table)
    - Add `result` column (text type with check constraint for 'save', 'goal', 'miss')

  2. Notes
    - These columns align with the shots table structure for consistency
    - Existing columns (x, y, type) remain for backward compatibility
*/

-- Add x_position column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'practice_shots' AND column_name = 'x_position'
  ) THEN
    ALTER TABLE practice_shots ADD COLUMN x_position real;
  END IF;
END $$;

-- Add y_position column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'practice_shots' AND column_name = 'y_position'
  ) THEN
    ALTER TABLE practice_shots ADD COLUMN y_position real;
  END IF;
END $$;

-- Add result column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'practice_shots' AND column_name = 'result'
  ) THEN
    ALTER TABLE practice_shots ADD COLUMN result text CHECK (result = ANY (ARRAY['save'::text, 'goal'::text, 'miss'::text]));
  END IF;
END $$;