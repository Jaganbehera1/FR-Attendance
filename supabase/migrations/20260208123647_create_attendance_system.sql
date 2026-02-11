/*
  # PM SHRI B.C HIGH SCHOOL, RANPUR - Attendance System

  ## Overview
  Complete attendance management system for students and headmaster with secure access control.

  ## 1. New Tables
  
  ### `profiles`
  User profiles extending auth.users with school-specific information
  - `id` (uuid, primary key) - References auth.users(id)
  - `role` (text) - User role: 'student' or 'headmaster'
  - `full_name` (text) - Full name of the user
  - `roll_number` (text, optional) - Student roll number (only for students)
  - `class` (text, optional) - Student class (only for students)
  - `section` (text, optional) - Student section (only for students)
  - `created_at` (timestamptz) - Profile creation timestamp

  ### `attendance`
  Daily attendance records submitted by students
  - `id` (uuid, primary key) - Unique attendance record ID
  - `profile_id` (uuid) - References profiles(id)
  - `attendance_date` (date) - Date of attendance
  - `check_in_time` (timestamptz) - Timestamp when attendance was marked
  - `created_at` (timestamptz) - Record creation timestamp
  - Unique constraint on (profile_id, attendance_date) - One attendance per student per day

  ## 2. Security (RLS Policies)
  
  ### profiles table
  - Students can view their own profile
  - Headmaster can view all profiles
  - Users can update their own profile

  ### attendance table
  - Students can insert their own attendance (once per day)
  - Students can view their own attendance records
  - Headmaster can view all attendance records
  - No updates or deletes allowed (data integrity)

  ## 3. Indexes
  - Index on attendance(profile_id, attendance_date) for fast lookups
  - Index on attendance(attendance_date) for date-based queries

  ## 4. Important Notes
  - RLS is enabled on all tables for security
  - Unique constraint prevents duplicate attendance entries
  - Default values ensure data consistency
  - Timestamps use UTC timezone
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('student', 'headmaster')),
  full_name text NOT NULL,
  roll_number text,
  class text,
  section text,
  created_at timestamptz DEFAULT now()
);

-- Create attendance table
CREATE TABLE IF NOT EXISTS attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  attendance_date date NOT NULL DEFAULT CURRENT_DATE,
  check_in_time timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  UNIQUE(profile_id, attendance_date)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_attendance_profile_date ON attendance(profile_id, attendance_date);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(attendance_date);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles table
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Headmaster can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'headmaster'
    )
  );

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- RLS Policies for attendance table
CREATE POLICY "Students can insert own attendance"
  ON attendance FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = profile_id
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'student'
    )
  );

CREATE POLICY "Students can view own attendance"
  ON attendance FOR SELECT
  TO authenticated
  USING (auth.uid() = profile_id);

CREATE POLICY "Headmaster can view all attendance"
  ON attendance FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'headmaster'
    )
  );