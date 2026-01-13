/*
  # Fix practice_shots table columns
  
  1. Changes
    - Make old columns (x, y, type, goalie_id) nullable for backward compatibility
    - Keep new columns (x_position, y_position, result, drill_id) for new implementation
  
  2. Notes
    - This allows the new shot tracking system to work without providing old column values
    - Existing data remains intact
*/

-- Make goalie_id nullable
ALTER TABLE practice_shots ALTER COLUMN goalie_id DROP NOT NULL;

-- Make x nullable
ALTER TABLE practice_shots ALTER COLUMN x DROP NOT NULL;

-- Make y nullable
ALTER TABLE practice_shots ALTER COLUMN y DROP NOT NULL;

-- Make type nullable
ALTER TABLE practice_shots ALTER COLUMN type DROP NOT NULL;

-- Make position nullable (already should be)
ALTER TABLE practice_shots ALTER COLUMN position DROP NOT NULL;