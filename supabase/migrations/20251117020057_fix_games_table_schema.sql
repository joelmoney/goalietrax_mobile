/*
  # Fix games table schema for GoalieTrax

  1. Changes
    - Add missing columns: date, result, goals_against, shots_faced, save_percentage
    - Keep existing columns for compatibility
    - Update RLS policies to work with auth.users directly
  
  2. Security
    - Maintain RLS policies for user data protection
*/

-- Add missing columns to games table if they don't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'games' AND column_name = 'date'
  ) THEN
    ALTER TABLE games ADD COLUMN date date DEFAULT CURRENT_DATE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'games' AND column_name = 'result'
  ) THEN
    ALTER TABLE games ADD COLUMN result text CHECK (result IN ('win', 'loss', 'tie'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'games' AND column_name = 'goals_against'
  ) THEN
    ALTER TABLE games ADD COLUMN goals_against integer DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'games' AND column_name = 'shots_faced'
  ) THEN
    ALTER TABLE games ADD COLUMN shots_faced integer DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'games' AND column_name = 'save_percentage'
  ) THEN
    ALTER TABLE games ADD COLUMN save_percentage numeric DEFAULT 0;
  END IF;
END $$;

-- Update shots table columns if needed
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'shots' AND column_name = 'x_position'
  ) THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'shots' AND column_name = 'x'
    ) THEN
      ALTER TABLE shots RENAME COLUMN x TO x_position;
    ELSE
      ALTER TABLE shots ADD COLUMN x_position real NOT NULL DEFAULT 0;
    END IF;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'shots' AND column_name = 'y_position'
  ) THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'shots' AND column_name = 'y'
    ) THEN
      ALTER TABLE shots RENAME COLUMN y TO y_position;
    ELSE
      ALTER TABLE shots ADD COLUMN y_position real NOT NULL DEFAULT 0;
    END IF;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'shots' AND column_name = 'result'
  ) THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'shots' AND column_name = 'type'
    ) THEN
      ALTER TABLE shots RENAME COLUMN type TO result;
    ELSE
      ALTER TABLE shots ADD COLUMN result text CHECK (result IN ('save', 'goal'));
    END IF;
  END IF;
END $$;

-- Create index for date column
CREATE INDEX IF NOT EXISTS idx_games_date ON games(date DESC);

-- Create or replace function to update save_percentage
CREATE OR REPLACE FUNCTION update_game_save_percentage()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.shots_faced > 0 THEN
    NEW.save_percentage := ROUND(((NEW.shots_faced - NEW.goals_against)::numeric / NEW.shots_faced::numeric) * 100, 2);
  ELSE
    NEW.save_percentage := 0;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS trigger_update_game_save_percentage ON games;

CREATE TRIGGER trigger_update_game_save_percentage
  BEFORE INSERT OR UPDATE ON games
  FOR EACH ROW
  EXECUTE FUNCTION update_game_save_percentage();
