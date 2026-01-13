/*
  # Create User Profile Trigger

  1. Changes
    - Add trigger function to automatically create user_profiles, user_roles entries when a new user signs up
    - This bypasses RLS issues during signup
    - Profiles are created with default values that can be updated later

  2. Security
    - Function runs with SECURITY DEFINER to bypass RLS
    - Only triggers on INSERT to auth.users
*/

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Insert user profile
  INSERT INTO public.user_profiles (user_id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name');

  -- Insert user role (default to 'user')
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'role', 'user'));

  -- Insert coach profile if role is coach
  IF (NEW.raw_user_meta_data->>'role' = 'coach' AND NEW.raw_user_meta_data->>'team_name' IS NOT NULL) THEN
    INSERT INTO public.coach_profiles (user_id, team_name)
    VALUES (NEW.id, NEW.raw_user_meta_data->>'team_name');
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();