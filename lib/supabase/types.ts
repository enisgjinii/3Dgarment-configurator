export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      model_settings: {
        Row: {
          id: string;
          model_id: string;
          model_name: string;
          category: string;
          is_enabled: boolean;
          is_trashed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          model_id: string;
          model_name: string;
          category: string;
          is_enabled?: boolean;
          is_trashed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          model_id?: string;
          model_name?: string;
          category?: string;
          is_enabled?: boolean;
          is_trashed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      user_configurations: {
        Row: {
          id: string;
          user_email: string | null;
          session_id: string | null;
          model_id: string;
          configuration: Json;
          screenshot_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_email?: string | null;
          session_id?: string | null;
          model_id: string;
          configuration: Json;
          screenshot_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_email?: string | null;
          session_id?: string | null;
          model_id?: string;
          configuration?: Json;
          screenshot_url?: string | null;
          created_at?: string;
        };
      };
      design_patterns: {
        Row: {
          id: string;
          name: string;
          category: string;
          texture_url: string;
          thumbnail_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          category: string;
          texture_url: string;
          thumbnail_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          category?: string;
          texture_url?: string;
          thumbnail_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      design_colors: {
        Row: {
          id: string;
          name: string;
          hex: string;
          category: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          hex: string;
          category?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          hex?: string;
          category?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      admin_users: {
        Row: {
          id: string;
          user_id: string;
          email: string;
          role: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          email: string;
          role?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          email?: string;
          role?: string;
          created_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
  };
}
