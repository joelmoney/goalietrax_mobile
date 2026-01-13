/*
  # Add Score Fields and Auto-Save Support

  1. Changes to `games` table
    - Add `team_score` (integer, nullable) - Your team's final score
    - Add `opponent_score` (integer, nullable) - Opponent's final score
    - Make `result` field nullable to support in-progress games
    - Add trigger to automatically calculate result from scores

  2. Security
    - Maintain existing RLS policies
    - Result is auto-calculated when scores are provided
*/

-- Add score fields to games table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'games' AND column_name = 'team_score'
  ) THEN
    ALTER TABLE games ADD COLUMN team_score integer;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'games' AND column_name = 'opponent_score'
  ) THEN
    ALTER TABLE games ADD COLUMN opponent_score integer;
  END IF;
END $$;

-- Create function to auto-calculate game result from scores
CREATE OR REPLACE FUNCTION calculate_game_result()
RETURNS TRIGGER AS $$
BEGIN
  -- Only calculate if both scores are provided
  IF NEW.team_score IS NOT NULL AND NEW.opponent_score IS NOT NULL THEN
    IF NEW.team_score > NEW.opponent_score THEN
      NEW.result := 'win';
    ELSIF NEW.team_score < NEW.opponent_score THEN
      NEW.result := 'loss';
    ELSE
      NEW.result := 'tie';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-calculate result on insert/update
DROP TRIGGER IF EXISTS auto_calculate_game_result ON games;
CREATE TRIGGER auto_calculate_game_result
  BEFORE INSERT OR UPDATE ON games
  FOR EACH ROW
  EXECUTE FUNCTION calculate_game_result();
