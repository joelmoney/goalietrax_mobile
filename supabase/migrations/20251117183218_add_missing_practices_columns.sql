/*
  # Add missing columns to practices table

  1. Changes
    - Add `date` column (date type) to practices table
    - Add `focus_areas` column (text array) to practices table
    - Set default value for date to current date
  
  2. Security
    - No RLS changes needed (already configured)
*/

-- Add date column to practices table
ALTER TABLE practices 
ADD COLUMN IF NOT EXISTS date date DEFAULT CURRENT_DATE;

-- Add focus_areas column to practices table
ALTER TABLE practices 
ADD COLUMN IF NOT EXISTS focus_areas text[];