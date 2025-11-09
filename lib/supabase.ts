import { createClient } from '@supabase/supabase-js';

// 🐛 FIXED: These must be the VARIABLE NAMES defined in your .env file,
// not the actual URL and Key values.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// --- The Database Type Definitions below this line are correct ---

export type Database = {
  public: {
    Tables: {
      roles: {
        Row: {
          id: string;
          name: 'Admin' | 'Trainer' | 'Member';
          created_at: string;
        };
      };
      users: {
        Row: {
          id: string;
          role_id: string;
          email: string;
          password_hash: string;
          first_name: string;
          last_name: string;
          phone: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      members: {
        Row: {
          id: string;
          user_id: string;
          emergency_contact_name: string | null;
          emergency_contact_phone: string | null;
          join_date: string;
          status: 'Active' | 'Inactive' | 'Frozen';
          created_at: string;
          updated_at: string;
        };
      };
      trainers: {
        Row: {
          id: string;
          user_id: string;
          bio: string | null;
          certifications: string | null;
          availability: any; // Consider refining 'any' if possible
          created_at: string;
          updated_at: string;
        };
      };
      membership_plans: {
        Row: {
          id: string;
          name: string;
          duration_days: number;
          price: number;
          benefits: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
      };
      member_memberships: {
        Row: {
          id: string;
          member_id: string;
          plan_id: string;
          start_date: string;
          end_date: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
      };
      attendance: {
        Row: {
          id: string;
          member_id: string;
          trainer_id: string | null;
          checkin_time: string;
          checkout_time: string | null;
          created_at: string;
        };
      };
      invoices: {
        Row: {
          id: string;
          member_id: string;
          plan_id: string | null;
          amount: number;
          due_date: string;
          status: 'due' | 'paid' | 'overdue';
          created_at: string;
        };
      };
      payments: {
        Row: {
          id: string;
          invoice_id: string;
          amount: number;
          method: string;
          paid_at: string;
          reference: string | null;
          created_at: string;
        };
      };
      equipment: {
        Row: {
          id: string;
          name: string;
          purchase_date: string | null;
          condition: string;
          next_maintenance_date: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      classes: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          capacity: number;
          start_time: string;
          end_time: string;
          trainer_id: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      class_bookings: {
        Row: {
          id: string;
          class_id: string;
          member_id: string;
          booked_at: string;
          status: 'booked' | 'cancelled' | 'attended';
        };
      };
    };
  };
};

// If you are using TypeScript, you should use the database type 
// when creating the client for better intellisense:
// export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);