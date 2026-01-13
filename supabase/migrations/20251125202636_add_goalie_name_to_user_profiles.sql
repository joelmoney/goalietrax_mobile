/*
  # Add goalie_name column to user_profiles

  1. Changes
    - Add `goalie_name` column to `user_profiles` table
      - Optional text field for users to set their goalie display name
      - Nullable (users can leave this blank)
  
  2. Notes
    - This allows users to have both a full name and a separate goalie name
    - Goalie name can be used for display in games and practices
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'goalie_name'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN goalie_name text;
  END IF;
END $$;
