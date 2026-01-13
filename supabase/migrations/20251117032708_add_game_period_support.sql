/*
  # Add Game Period Support

  1. Changes to Tables
    - `games` table
      - Add `game_format` column to specify 'halves' or 'quarters'
      - Update `name` column to be nullable for game/tournament name
    
    - `shots` table
      - Update `half` column to `period` with text type to support 'half_1', 'half_2', 'q1', 'q2', 'q3', 'q4'
  
  2. Notes
    - Existing data will be preserved
    - Default game format is 'halves' for backward compatibility
    - Period values: 'half_1', 'half_2', 'q1', 'q2', 'q3', 'q4'
*/

-- Add game_format column to games table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'games' AND column_name = 'game_format'
  ) THEN
    ALTER TABLE games ADD COLUMN game_format text DEFAULT 'halves' CHECK (game_format IN ('halves', 'quarters'));
  END IF;
END $$;

-- Rename half column to period and change type
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'shots' AND column_name = 'half'
  ) THEN
    -- First, add the new period column
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'shots' AND column_name = 'period'
    ) THEN
      ALTER TABLE shots ADD COLUMN period text;
      
      -- Migrate existing data: 1 -> 'half_1', 2 -> 'half_2'
      UPDATE shots SET period = CASE 
        WHEN half = 1 THEN 'half_1'
        WHEN half = 2 THEN 'half_2'
        ELSE 'half_1'
      END;
      
      -- Make period NOT NULL and add constraint
      ALTER TABLE shots ALTER COLUMN period SET NOT NULL;
      ALTER TABLE shots ADD CONSTRAINT shots_period_check 
        CHECK (period IN ('half_1', 'half_2', 'q1', 'q2', 'q3', 'q4'));
      
      -- Drop the old half column
      ALTER TABLE shots DROP COLUMN half;
    END IF;
  END IF;
END $$;