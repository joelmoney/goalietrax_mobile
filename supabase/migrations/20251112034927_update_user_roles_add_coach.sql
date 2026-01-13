/*
  # Update User Roles to Support Coach Role

  1. Changes
    - Drop existing role constraint on user_roles table
    - Add new constraint that allows 'user', 'coach', and 'admin' roles
    - Update default value to remain 'user'

  2. Security
    - No changes to RLS policies (already secure)
    - Only affects role validation

  3. Important Notes
    - Existing 'user' and 'admin' roles remain unchanged
    - New 'coach' role is now available for assignment
    - Role values are: 'user' (default), 'coach', 'admin'
*/

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conrelid = 'user_roles'::regclass 
    AND conname = 'user_roles_role_check'
  ) THEN
    ALTER TABLE user_roles DROP CONSTRAINT user_roles_role_check;
  END IF;
END $$;

ALTER TABLE user_roles 
  ADD CONSTRAINT user_roles_role_check 
  CHECK (role = ANY (ARRAY['user'::text, 'coach'::text, 'admin'::text]));