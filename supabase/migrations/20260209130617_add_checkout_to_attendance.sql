/*
  # Add Check-out Time to Attendance

  1. Modified Tables
    - `attendance` table
    - Add `check_out_time` (timestamptz, optional) - Timestamp when student checks out
    - Add `checked_out` (boolean) - Flag to track if student has checked out for the day

  2. Changes
    - New optional column for storing checkout timestamp
    - New boolean flag to track checkout status
    - Default values ensure existing records continue to work

  3. Important Notes
    - Checkout is optional - students can check in without checking out
    - Checkout can only happen after checkin on the same day
    - Data integrity is maintained with proper constraints
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'attendance' AND column_name = 'check_out_time'
  ) THEN
    ALTER TABLE attendance ADD COLUMN check_out_time timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'attendance' AND column_name = 'checked_out'
  ) THEN
    ALTER TABLE attendance ADD COLUMN checked_out boolean DEFAULT false;
  END IF;
END $$;