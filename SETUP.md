# Setup Instructions

## Issue: "Loading..." Screen with Supabase Connection Error

The application is trying to connect to Supabase but cannot because:
1. **Missing Supabase credentials** in `.env.local`
2. **No error handling** to show what went wrong

## How to Fix

### Step 1: Set up Supabase

1. Go to [supabase.com](https://supabase.com)
2. Sign up or log in
3. Create a new project or use an existing one
4. Go to **Settings > API**
5. Copy:
   - **Project URL** (looks like: `https://xxxxxxx.supabase.co`)
   - **Anon Public Key** (the long string)

### Step 2: Configure Environment Variables

Edit `.env.local` file in the project root and replace the placeholders:

```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-actual-anon-key-here
```

### Step 3: Restart the Application

1. Stop the dev server (Ctrl+C)
2. Run: `npm run dev`
3. The app should now load the Landing Page

## What the Application Does

### On Startup:
1. **AuthProvider** initializes in `src/contexts/AuthContext.tsx`
2. Calls `supabase.auth.getSession()` to check if user is logged in
3. If user exists, loads their profile from the `profiles` table
4. Sets `loading` state to `false` when complete
5. If error occurs (like network error), shows error message with retry button

### User Flows:
- **Student**: Click "Student" → Uses face recognition for check-in/out
- **Headmaster**: Click "Headmaster" → Login → View dashboard with attendance records

## Components Overview

- `App.tsx` - Main app with routing logic
- `AuthContext.tsx` - Authentication state management
- `LoginForm.tsx` - Headmaster login
- `RegisterForm.tsx` - Headmaster registration
- `FaceAttendancePage.tsx` - Student check-in/out
- `StudentDashboard.tsx` - Student info display
- `HeadmasterDashboard.tsx` - Admin dashboard

## Database Tables Required

The app expects these tables in Supabase:
- `profiles` - User profiles with role (headmaster/student)
- `attendance` - Attendance records
- `face_registrations` - Facial recognition data

Create these tables using the migrations in `supabase/migrations/`
