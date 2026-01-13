/*
  # Add Practice Name Field

  1. Changes to Tables
    - `practices` table
      - Add `name` column (optional text field for practice session name)
  
  2. Notes
    - Allows users to name their practice sessions for better organization
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'practices' AND column_name = 'name'
  ) THEN
    ALTER TABLE practices ADD COLUMN name text;
  END IF;
END $$;