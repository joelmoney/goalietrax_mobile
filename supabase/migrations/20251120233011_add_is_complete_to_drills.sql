/*
  # Add is_complete field to drills table

  1. Changes
    - Add `is_complete` boolean column to drills table
    - Default value is false (drill is in progress)
    - This field indicates whether a drill has been completed
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'drills' AND column_name = 'is_complete'
  ) THEN
    ALTER TABLE drills ADD COLUMN is_complete boolean DEFAULT false;
  END IF;
END $$;
