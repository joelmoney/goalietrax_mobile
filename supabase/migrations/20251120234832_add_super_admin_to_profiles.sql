/*
  # Add Super Admin Support

  1. Changes
    - Add `super_admin` boolean column to user_profiles table
    - Default value is false (regular user)
    - This field indicates whether a user has super admin privileges
  
  2. Notes
    - Super admins will have access to admin dashboard
    - Only super admins can view system-wide statistics
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'super_admin'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN super_admin boolean DEFAULT false;
  END IF;
END $$;
