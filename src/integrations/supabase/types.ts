export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string | null
          actor_id: string | null
          actor_name: string | null
          created_by_id: string | null
          created_date: string
          details: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          updated_date: string
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          actor_id?: string | null
          actor_name?: string | null
          created_by_id?: string | null
          created_date?: string
          details?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          updated_date?: string
        }
        Update: {
          action?: string | null
          actor_id?: string | null
          actor_name?: string | null
          created_by_id?: string | null
          created_date?: string
          details?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          updated_date?: string
        }
        Relationships: []
      }
      agent_configs: {
        Row: {
          cities: Json | null
          created_by_id: string | null
          created_date: string
          enabled: boolean | null
          id: string
          interval_minutes: number | null
          last_run_at: string | null
          last_run_created: number | null
          last_run_message: string | null
          last_run_status: string | null
          leads_per_day: number | null
          place_types: Json | null
          radius_km: number | null
          region: string | null
          segments: Json | null
          services: Json | null
          updated_date: string
        }
        ComputedFields: never
        Insert: {
          cities?: Json | null
          created_by_id?: string | null
          created_date?: string
          enabled?: boolean | null
          id?: string
          interval_minutes?: number | null
          last_run_at?: string | null
          last_run_created?: number | null
          last_run_message?: string | null
          last_run_status?: string | null
          leads_per_day?: number | null
          place_types?: Json | null
          radius_km?: number | null
          region?: string | null
          segments?: Json | null
          services?: Json | null
          updated_date?: string
        }
        Update: {
          cities?: Json | null
          created_by_id?: string | null
          created_date?: string
          enabled?: boolean | null
          id?: string
          interval_minutes?: number | null
          last_run_at?: string | null
          last_run_created?: number | null
          last_run_message?: string | null
          last_run_status?: string | null
          leads_per_day?: number | null
          place_types?: Json | null
          radius_km?: number | null
          region?: string | null
          segments?: Json | null
          services?: Json | null
          updated_date?: string
        }
        Relationships: []
      }
      agent_runs: {
        Row: {
          created_by_id: string | null
          created_date: string
          duplicates: number | null
          error_message: string | null
          finished_at: string | null
          id: string
          leads_created: number | null
          leads_found: number | null
          provider: string | null
          queries: Json | null
          started_at: string | null
          status: string | null
          trigger: string | null
          updated_date: string
        }
        ComputedFields: never
        Insert: {
          created_by_id?: string | null
          created_date?: string
          duplicates?: number | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          leads_created?: number | null
          leads_found?: number | null
          provider?: string | null
          queries?: Json | null
          started_at?: string | null
          status?: string | null
          trigger?: string | null
          updated_date?: string
        }
        Update: {
          created_by_id?: string | null
          created_date?: string
          duplicates?: number | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          leads_created?: number | null
          leads_found?: number | null
          provider?: string | null
          queries?: Json | null
          started_at?: string | null
          status?: string | null
          trigger?: string | null
          updated_date?: string
        }
        Relationships: []
      }
      integration_configs: {
        Row: {
          created_by_id: string | null
          created_date: string
          id: string
          last_check_at: string | null
          last_check_message: string | null
          last_check_status: string | null
          provider: string | null
          updated_by_name: string | null
          updated_date: string
        }
        ComputedFields: never
        Insert: {
          created_by_id?: string | null
          created_date?: string
          id?: string
          last_check_at?: string | null
          last_check_message?: string | null
          last_check_status?: string | null
          provider?: string | null
          updated_by_name?: string | null
          updated_date?: string
        }
        Update: {
          created_by_id?: string | null
          created_date?: string
          id?: string
          last_check_at?: string | null
          last_check_message?: string | null
          last_check_status?: string | null
          provider?: string | null
          updated_by_name?: string | null
          updated_date?: string
        }
        Relationships: []
      }
      lead_activities: {
        Row: {
          actor_id: string | null
          actor_name: string | null
          created_by_id: string | null
          created_date: string
          id: string
          lead_company: string | null
          lead_id: string | null
          lead_owner_id: string | null
          message: string | null
          status_from: string | null
          status_to: string | null
          type: string | null
          updated_date: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_name?: string | null
          created_by_id?: string | null
          created_date?: string
          id?: string
          lead_company?: string | null
          lead_id?: string | null
          lead_owner_id?: string | null
          message?: string | null
          status_from?: string | null
          status_to?: string | null
          type?: string | null
          updated_date?: string
        }
        Update: {
          actor_id?: string | null
          actor_name?: string | null
          created_by_id?: string | null
          created_date?: string
          id?: string
          lead_company?: string | null
          lead_id?: string | null
          lead_owner_id?: string | null
          message?: string | null
          status_from?: string | null
          status_to?: string | null
          type?: string | null
          updated_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_claims: {
        Row: {
          active: boolean | null
          claimed_at: string | null
          created_by_id: string | null
          created_date: string
          id: string
          lead_company: string | null
          lead_id: string | null
          released_at: string | null
          updated_date: string
          user_id: string | null
          user_name: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          claimed_at?: string | null
          created_by_id?: string | null
          created_date?: string
          id?: string
          lead_company?: string | null
          lead_id?: string | null
          released_at?: string | null
          updated_date?: string
          user_id?: string | null
          user_name?: string | null
        }
        Update: {
          active?: boolean | null
          claimed_at?: string | null
          created_by_id?: string | null
          created_date?: string
          id?: string
          lead_company?: string | null
          lead_id?: string | null
          released_at?: string | null
          updated_date?: string
          user_id?: string | null
          user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_claims_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_tasks: {
        Row: {
          created_by_id: string | null
          created_date: string
          done: boolean
          done_at: string | null
          due_at: string | null
          id: string
          lead_company: string | null
          lead_id: string | null
          owner_id: string | null
          owner_name: string | null
          title: string
          updated_date: string
        }
        ComputedFields: never
        Insert: {
          created_by_id?: string | null
          created_date?: string
          done?: boolean
          done_at?: string | null
          due_at?: string | null
          id?: string
          lead_company?: string | null
          lead_id?: string | null
          owner_id?: string | null
          owner_name?: string | null
          title?: string
          updated_date?: string
        }
        Update: {
          created_by_id?: string | null
          created_date?: string
          done?: boolean
          done_at?: string | null
          due_at?: string | null
          id?: string
          lead_company?: string | null
          lead_id?: string | null
          owner_id?: string | null
          owner_name?: string | null
          title?: string
          updated_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_tasks_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          address: string | null
          assigned_at: string | null
          assigned_to_id: string | null
          assigned_to_name: string | null
          captured_at: string | null
          city: string | null
          company_name: string
          contact_name: string | null
          contract_value: number | null
          created_by_id: string | null
          created_date: string
          deal_value: number | null
          domain: string | null
          email: string | null
          external_id: string | null
          follow_up_at: string | null
          id: string
          invalid_reason: string | null
          is_available: boolean
          last_contact_at: string | null
          latitude: number | null
          longitude: number | null
          phone: string | null
          pipeline_position: number | null
          reason: string | null
          segment: string | null
          service: string | null
          source: string | null
          source_url: string | null
          state: string | null
          status: string
          updated_date: string
          website: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          assigned_at?: string | null
          assigned_to_id?: string | null
          assigned_to_name?: string | null
          captured_at?: string | null
          city?: string | null
          company_name?: string
          contact_name?: string | null
          contract_value?: number | null
          created_by_id?: string | null
          created_date?: string
          deal_value?: number | null
          domain?: string | null
          email?: string | null
          external_id?: string | null
          follow_up_at?: string | null
          id?: string
          invalid_reason?: string | null
          is_available?: boolean
          last_contact_at?: string | null
          latitude?: number | null
          longitude?: number | null
          phone?: string | null
          pipeline_position?: number | null
          reason?: string | null
          segment?: string | null
          service?: string | null
          source?: string | null
          source_url?: string | null
          state?: string | null
          status?: string
          updated_date?: string
          website?: string | null
          whatsapp?: string | null
        }
        Update: {
          address?: string | null
          assigned_at?: string | null
          assigned_to_id?: string | null
          assigned_to_name?: string | null
          captured_at?: string | null
          city?: string | null
          company_name?: string
          contact_name?: string | null
          contract_value?: number | null
          created_by_id?: string | null
          created_date?: string
          deal_value?: number | null
          domain?: string | null
          email?: string | null
          external_id?: string | null
          follow_up_at?: string | null
          id?: string
          invalid_reason?: string | null
          is_available?: boolean
          last_contact_at?: string | null
          latitude?: number | null
          longitude?: number | null
          phone?: string | null
          pipeline_position?: number | null
          reason?: string | null
          segment?: string | null
          service?: string | null
          source?: string | null
          source_url?: string | null
          state?: string | null
          status?: string
          updated_date?: string
          website?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_date: string
          email: string
          full_name: string
          id: string
          updated_date: string
        }
        ComputedFields: never
        Insert: {
          created_date?: string
          email?: string
          full_name?: string
          id: string
          updated_date?: string
        }
        Update: {
          created_date?: string
          email?: string
          full_name?: string
          id?: string
          updated_date?: string
        }
        Relationships: []
      }
      support_conversations: {
        Row: {
          created_by_id: string | null
          created_date: string
          id: string
          last_message_at: string | null
          title: string | null
          updated_date: string
          user_id: string | null
          user_name: string | null
        }
        ComputedFields: never
        Insert: {
          created_by_id?: string | null
          created_date?: string
          id?: string
          last_message_at?: string | null
          title?: string | null
          updated_date?: string
          user_id?: string | null
          user_name?: string | null
        }
        Update: {
          created_by_id?: string | null
          created_date?: string
          id?: string
          last_message_at?: string | null
          title?: string | null
          updated_date?: string
          user_id?: string | null
          user_name?: string | null
        }
        Relationships: []
      }
      support_messages: {
        Row: {
          content: string | null
          conversation_id: string | null
          created_by_id: string | null
          created_date: string
          id: string
          role: string | null
          updated_date: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          conversation_id?: string | null
          created_by_id?: string | null
          created_date?: string
          id?: string
          role?: string | null
          updated_date?: string
        }
        Update: {
          content?: string | null
          conversation_id?: string | null
          created_by_id?: string | null
          created_date?: string
          id?: string
          role?: string | null
          updated_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "support_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
