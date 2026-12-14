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
      app_owner: {
        Row: {
          created_at: string
          owner_id: string
          singleton: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          owner_id: string
          singleton?: boolean
        }
        Update: {
          created_at?: string
          owner_id?: string
          singleton?: boolean
        }
        Relationships: []
      }
      knowledge_points: {
        Row: {
          archived: boolean
          chapter: string
          created_at: string
          grade: string
          id: string
          owner_id: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          chapter: string
          created_at?: string
          grade: string
          id?: string
          owner_id?: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          archived?: boolean
          chapter?: string
          created_at?: string
          grade?: string
          id?: string
          owner_id?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      lessons: {
        Row: {
          content: string
          created_at: string
          feedback: string
          homework: string
          homework_completion: string
          id: string
          knowledge_updates: NonNullable<Json>
          lesson_date: string
          next_plan: string
          owner_id: string
          performance: string
          problems: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          feedback?: string
          homework?: string
          homework_completion?: string
          id?: string
          knowledge_updates?: NonNullable<Json>
          lesson_date: string
          next_plan?: string
          owner_id?: string
          performance?: string
          problems?: string
          student_id: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          feedback?: string
          homework?: string
          homework_completion?: string
          id?: string
          knowledge_updates?: NonNullable<Json>
          lesson_date?: string
          next_plan?: string
          owner_id?: string
          performance?: string
          problems?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lessons_student_id_owner_id_fkey"
            columns: ["student_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      monthly_reports: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          id: string
          owner_id: string
          period_end: string
          period_start: string
          snapshot: NonNullable<Json>
          student_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          created_at?: string
          id?: string
          owner_id?: string
          period_end: string
          period_start: string
          snapshot?: NonNullable<Json>
          student_id: string
          title: string
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          id?: string
          owner_id?: string
          period_end?: string
          period_start?: string
          snapshot?: NonNullable<Json>
          student_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "monthly_reports_student_id_owner_id_fkey"
            columns: ["student_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      student_knowledge: {
        Row: {
          id: string
          knowledge_point_id: string
          last_lesson_id: string | null
          note: string
          owner_id: string
          status: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          knowledge_point_id: string
          last_lesson_id?: string | null
          note?: string
          owner_id?: string
          status?: string
          student_id: string
          updated_at?: string
        }
        Update: {
          id?: string
          knowledge_point_id?: string
          last_lesson_id?: string | null
          note?: string
          owner_id?: string
          status?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_knowledge_knowledge_point_id_owner_id_fkey"
            columns: ["knowledge_point_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "knowledge_points"
            referencedColumns: ["id", "owner_id"]
          },
          {
            foreignKeyName: "student_knowledge_last_lesson_id_student_id_owner_id_fkey"
            columns: ["last_lesson_id", "student_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id", "student_id", "owner_id"]
          },
          {
            foreignKeyName: "student_knowledge_student_id_owner_id_fkey"
            columns: ["student_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      students: {
        Row: {
          archived: boolean
          created_at: string
          goal: string
          grade: string
          id: string
          name: string
          notes: string
          owner_id: string
          parent_requirements: string
          school: string
          school_context: string
          start_date: string | null
          traits: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          created_at?: string
          goal?: string
          grade: string
          id?: string
          name: string
          notes?: string
          owner_id?: string
          parent_requirements?: string
          school?: string
          school_context?: string
          start_date?: string | null
          traits?: string
          updated_at?: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          goal?: string
          grade?: string
          id?: string
          name?: string
          notes?: string
          owner_id?: string
          parent_requirements?: string
          school?: string
          school_context?: string
          start_date?: string | null
          traits?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      consume_ai_quota: { Args: Record<PropertyKey, never>; Returns: boolean }
      delete_lesson: {
        Args: { p_expected_updated_at: string; p_lesson_id: string }
        Returns: string
      }
      is_app_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
      monthly_report_context: {
        Args: {
          p_period_end: string
          p_period_start: string
          p_student_id: string
        }
        Returns: Json
      }
      save_lesson: {
        Args: {
          p_expected_updated_at?: string
          p_lesson: Json
          p_mastery_versions?: Json
        }
        Returns: {
          content: string
          created_at: string
          feedback: string
          homework: string
          homework_completion: string
          id: string
          knowledge_updates: NonNullable<Json>
          lesson_date: string
          next_plan: string
          owner_id: string
          performance: string
          problems: string
          student_id: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "lessons"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_monthly_report: {
        Args: {
          p_content: Json
          p_expected_snapshot_hash?: string
          p_period_end: string
          p_period_start: string
          p_student_id: string
          p_title?: string
        }
        Returns: {
          content: NonNullable<Json>
          created_at: string
          id: string
          owner_id: string
          period_end: string
          period_start: string
          snapshot: NonNullable<Json>
          student_id: string
          title: string
        }
        SetofOptions: {
          from: "*"
          to: "monthly_reports"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
