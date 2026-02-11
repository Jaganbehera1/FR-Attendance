export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          role: 'student' | 'headmaster';
          full_name: string;
          roll_number: string | null;
          class: string | null;
          section: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          role: 'student' | 'headmaster';
          full_name: string;
          roll_number?: string | null;
          class?: string | null;
          section?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          role?: 'student' | 'headmaster';
          full_name?: string;
          roll_number?: string | null;
          class?: string | null;
          section?: string | null;
          created_at?: string;
        };
      };
      attendance: {
        Row: {
          id: string;
          profile_id: string;
          attendance_date: string;
          check_in_time: string;
          check_out_time: string | null;
          checked_out: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          attendance_date?: string;
          check_in_time?: string;
          check_out_time?: string | null;
          checked_out?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string;
          attendance_date?: string;
          check_in_time?: string;
          check_out_time?: string | null;
          checked_out?: boolean;
          created_at?: string;
        };
      };
      face_registrations: {
        Row: {
          id: string;
          profile_id: string;
          face_descriptor: Record<string, any>;
          registered_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          face_descriptor: Record<string, any>;
          registered_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string;
          face_descriptor?: Record<string, any>;
          registered_at?: string;
          updated_at?: string;
        };
      };
    };
  };
};

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Attendance = Database['public']['Tables']['attendance']['Row'];
export type FaceRegistration = Database['public']['Tables']['face_registrations']['Row'];
