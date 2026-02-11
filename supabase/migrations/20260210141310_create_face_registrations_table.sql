/*
  # Create Face Registrations Table

  1. New Tables
    - `face_registrations`
      - `id` (uuid, primary key) - Unique identifier
      - `profile_id` (uuid, foreign key) - References profiles table
      - `face_descriptor` (jsonb) - Stores face embedding/descriptor from face-api.js
      - `registered_at` (timestamptz) - When face was registered
      - `updated_at` (timestamptz) - Last update time

  2. Security
    - Enable RLS on `face_registrations` table
    - Headmaster can view all registrations
    - Students can only view/manage their own face data

  3. Important Notes
    - Face descriptors are 128-dimensional arrays from face-api.js
    - One profile can have multiple face registrations
    - Used for face recognition matching during attendance
    - Data is sensitive and should be protected with RLS
*/

CREATE TABLE IF NOT EXISTS face_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  face_descriptor jsonb NOT NULL,
  registered_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(profile_id)
);

ALTER TABLE face_registrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Headmaster can view all face registrations"
  ON face_registrations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'headmaster'
    )
  );

CREATE POLICY "Students can view own face registration"
  ON face_registrations FOR SELECT
  TO authenticated
  USING (profile_id = auth.uid());

CREATE POLICY "Headmaster can insert face registrations"
  ON face_registrations FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'headmaster'
    )
  );

CREATE POLICY "Students can insert own face registration"
  ON face_registrations FOR INSERT
  TO authenticated
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY "Headmaster can update all face registrations"
  ON face_registrations FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'headmaster'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'headmaster'
    )
  );

CREATE POLICY "Students can update own face registration"
  ON face_registrations FOR UPDATE
  TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY "Headmaster can delete face registrations"
  ON face_registrations FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'headmaster'
    )
  );

CREATE INDEX IF NOT EXISTS idx_face_registrations_profile_id
  ON face_registrations(profile_id);