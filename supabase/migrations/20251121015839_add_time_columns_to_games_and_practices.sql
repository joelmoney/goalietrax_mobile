/*
  # Add time columns to games and practices tables

  1. Changes to `games` table
    - Add `time` column (text, nullable) to store time in 12-hour format (e.g., "2:30 PM")
  
  2. Changes to `practices` table
    - Add `time` column (text, nullable) to store time in 12-hour format (e.g., "2:30 PM")
  
  3. Notes
    - Existing records will have NULL time values
    - New records will store time in user-friendly 12-hour format
    - Time field is optional to maintain compatibility with existing data
*/

-- Add time column to games table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'games' AND column_name = 'time'
  ) THEN
    ALTER TABLE games ADD COLUMN time text;
  END IF;
END $$;

-- Add time column to practices table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'practices' AND column_name = 'time'
  ) THEN
    ALTER TABLE practices ADD COLUMN time text;
  END IF;
END $$;
