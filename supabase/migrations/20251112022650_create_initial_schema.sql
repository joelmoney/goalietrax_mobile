/*
  # Initial GoalieTrax Database Schema

  1. New Tables
    - `profiles`
      - `id` (uuid, references auth.users, primary key)
      - `email` (text)
      - `full_name` (text, optional)
      - `team` (text, optional)
      - `position` (text, default 'goalie')
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `games`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `date` (date)
      - `opponent` (text)
      - `result` (text: win/loss/tie)
      - `goals_against` (integer, default 0)
      - `shots_faced` (integer, default 0)
      - `save_percentage` (numeric, calculated)
      - `notes` (text, optional)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `shots`
      - `id` (uuid, primary key)
      - `game_id` (uuid, references games)
      - `x_position` (numeric, 0-100 representing percentage)
      - `y_position` (numeric, 0-100 representing percentage)
      - `result` (text: save/goal)
      - `shot_type` (text, optional: wrist/slap/snap/backhand/deflection/other)
      - `timestamp` (timestamptz)
      - `created_at` (timestamptz)
    
    - `practices`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `date` (date)
      - `duration_minutes` (integer, default 0)
      - `focus_areas` (text array, optional)
      - `notes` (text, optional)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `practice_shots`
      - `id` (uuid, primary key)
      - `practice_id` (uuid, references practices)
      - `x_position` (numeric)
      - `y_position` (numeric)
      - `result` (text: save/goal)
      - `shot_type` (text, optional)
      - `timestamp` (timestamptz)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
    - Profiles are readable by owner only
    - Games, shots, practices are fully manageable by owner
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  team text,
  position text DEFAULT 'goalie',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Create games table
CREATE TABLE IF NOT EXISTS games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT CURRENT_DATE,
  opponent text NOT NULL,
  result text CHECK (result IN ('win', 'loss', 'tie')),
  goals_against integer DEFAULT 0,
  shots_faced integer DEFAULT 0,
  save_percentage numeric DEFAULT 0,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE games ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own games"
  ON games FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own games"
  ON games FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own games"
  ON games FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own games"
  ON games FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create shots table
CREATE TABLE IF NOT EXISTS shots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  x_position numeric NOT NULL,
  y_position numeric NOT NULL,
  result text NOT NULL CHECK (result IN ('save', 'goal')),
  shot_type text CHECK (shot_type IN ('wrist', 'slap', 'snap', 'backhand', 'deflection', 'other')),
  timestamp timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE shots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view shots for own games"
  ON shots FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM games
      WHERE games.id = shots.game_id
      AND games.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert shots for own games"
  ON shots FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM games
      WHERE games.id = shots.game_id
      AND games.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update shots for own games"
  ON shots FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM games
      WHERE games.id = shots.game_id
      AND games.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM games
      WHERE games.id = shots.game_id
      AND games.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete shots for own games"
  ON shots FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM games
      WHERE games.id = shots.game_id
      AND games.user_id = auth.uid()
    )
  );

-- Create practices table
CREATE TABLE IF NOT EXISTS practices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT CURRENT_DATE,
  duration_minutes integer DEFAULT 0,
  focus_areas text[],
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE practices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own practices"
  ON practices FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own practices"
  ON practices FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own practices"
  ON practices FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own practices"
  ON practices FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create practice_shots table
CREATE TABLE IF NOT EXISTS practice_shots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  practice_id uuid NOT NULL REFERENCES practices(id) ON DELETE CASCADE,
  x_position numeric NOT NULL,
  y_position numeric NOT NULL,
  result text NOT NULL CHECK (result IN ('save', 'goal')),
  shot_type text CHECK (shot_type IN ('wrist', 'slap', 'snap', 'backhand', 'deflection', 'other')),
  timestamp timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE practice_shots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view shots for own practices"
  ON practice_shots FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM practices
      WHERE practices.id = practice_shots.practice_id
      AND practices.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert shots for own practices"
  ON practice_shots FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM practices
      WHERE practices.id = practice_shots.practice_id
      AND practices.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update shots for own practices"
  ON practice_shots FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM practices
      WHERE practices.id = practice_shots.practice_id
      AND practices.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM practices
      WHERE practices.id = practice_shots.practice_id
      AND practices.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete shots for own practices"
  ON practice_shots FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM practices
      WHERE practices.id = practice_shots.practice_id
      AND practices.user_id = auth.uid()
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_games_user_id ON games(user_id);
CREATE INDEX IF NOT EXISTS idx_games_date ON games(date DESC);
CREATE INDEX IF NOT EXISTS idx_shots_game_id ON shots(game_id);
CREATE INDEX IF NOT EXISTS idx_practices_user_id ON practices(user_id);
CREATE INDEX IF NOT EXISTS idx_practices_date ON practices(date DESC);
CREATE INDEX IF NOT EXISTS idx_practice_shots_practice_id ON practice_shots(practice_id);

-- Create function to automatically update save_percentage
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

CREATE TRIGGER trigger_update_game_save_percentage
  BEFORE INSERT OR UPDATE ON games
  FOR EACH ROW
  EXECUTE FUNCTION update_game_save_percentage();

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_update_games_updated_at
  BEFORE UPDATE ON games
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_update_practices_updated_at
  BEFORE UPDATE ON practices
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
