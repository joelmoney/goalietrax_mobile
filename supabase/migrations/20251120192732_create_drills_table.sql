/*
  # Create drills table for practice drill tracking

  1. New Tables
    - `drills`
      - `id` (uuid, primary key)
      - `practice_id` (uuid, foreign key to practices)
      - `user_id` (uuid, foreign key to auth.users)
      - `name` (text, drill name like "1 on 1")
      - `notes` (text, optional notes about the drill)
      - `created_at` (timestamptz)

  2. Changes to practice_shots
    - Add `drill_id` column (uuid, foreign key to drills)
    - Make this optional to support existing data

  3. Security
    - Enable RLS on drills table
    - Add policies for authenticated users to manage their own drills
*/

-- Create drills table
CREATE TABLE IF NOT EXISTS drills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  practice_id uuid REFERENCES practices(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  notes text,
  created_at timestamptz DEFAULT now()
);

-- Add drill_id to practice_shots if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'practice_shots' AND column_name = 'drill_id'
  ) THEN
    ALTER TABLE practice_shots ADD COLUMN drill_id uuid REFERENCES drills(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Enable RLS
ALTER TABLE drills ENABLE ROW LEVEL SECURITY;

-- Policies for drills
CREATE POLICY "Users can view own drills"
  ON drills FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own drills"
  ON drills FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own drills"
  ON drills FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own drills"
  ON drills FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);