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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      anniversary_items: {
        Row: {
          body: string | null
          created_at: string
          id: string
          moment_id: string | null
          photo_path: string | null
          section: Database["public"]["Enums"]["anniversary_section"]
          sort_order: number
          title: string | null
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          moment_id?: string | null
          photo_path?: string | null
          section: Database["public"]["Enums"]["anniversary_section"]
          sort_order?: number
          title?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          moment_id?: string | null
          photo_path?: string | null
          section?: Database["public"]["Enums"]["anniversary_section"]
          sort_order?: number
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "anniversary_items_moment_id_fkey"
            columns: ["moment_id"]
            isOneToOne: false
            referencedRelation: "moments"
            referencedColumns: ["id"]
          },
        ]
      }
      anniversary_slides: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          photo_path: string
          sort_order: number
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          photo_path: string
          sort_order?: number
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          photo_path?: string
          sort_order?: number
        }
        Relationships: []
      }
      bucket_items: {
        Row: {
          created_at: string
          created_by: string | null
          done: boolean
          done_on: string | null
          id: string
          moment_id: string | null
          notes: string | null
          title: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          done?: boolean
          done_on?: string | null
          id?: string
          moment_id?: string | null
          notes?: string | null
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          done?: boolean
          done_on?: string | null
          id?: string
          moment_id?: string | null
          notes?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "bucket_items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bucket_items_moment_id_fkey"
            columns: ["moment_id"]
            isOneToOne: false
            referencedRelation: "moments"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          category: Database["public"]["Enums"]["event_category"]
          created_at: string
          created_by: string | null
          date: string
          emoji: string | null
          id: string
          notes: string | null
          repeats_yearly: boolean
          start_time: string | null
          title: string
        }
        Insert: {
          category?: Database["public"]["Enums"]["event_category"]
          created_at?: string
          created_by?: string | null
          date: string
          emoji?: string | null
          id?: string
          notes?: string | null
          repeats_yearly?: boolean
          start_time?: string | null
          title: string
        }
        Update: {
          category?: Database["public"]["Enums"]["event_category"]
          created_at?: string
          created_by?: string | null
          date?: string
          emoji?: string | null
          id?: string
          notes?: string | null
          repeats_yearly?: boolean
          start_time?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          text: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          text: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      moment_photos: {
        Row: {
          created_at: string
          created_by: string | null
          height: number
          id: string
          moment_id: string
          photo_path: string
          sort_order: number
          taken_at: string | null
          thumb_path: string
          width: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          height: number
          id?: string
          moment_id: string
          photo_path: string
          sort_order?: number
          taken_at?: string | null
          thumb_path: string
          width: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          height?: number
          id?: string
          moment_id?: string
          photo_path?: string
          sort_order?: number
          taken_at?: string | null
          thumb_path?: string
          width?: number
        }
        Relationships: [
          {
            foreignKeyName: "moment_photos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moment_photos_moment_id_fkey"
            columns: ["moment_id"]
            isOneToOne: false
            referencedRelation: "moments"
            referencedColumns: ["id"]
          },
        ]
      }
      moments: {
        Row: {
          cover_photo_id: string | null
          created_at: string
          created_by: string | null
          date: string
          description: string | null
          id: string
          lat: number | null
          lng: number | null
          location_name: string | null
          title: string
        }
        Insert: {
          cover_photo_id?: string | null
          created_at?: string
          created_by?: string | null
          date: string
          description?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          location_name?: string | null
          title: string
        }
        Update: {
          cover_photo_id?: string | null
          created_at?: string
          created_by?: string | null
          date?: string
          description?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          location_name?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "moments_cover_photo_id_fkey"
            columns: ["cover_photo_id"]
            isOneToOne: false
            referencedRelation: "moment_photos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          first_seen_anniversary_at: string | null
          id: string
          is_builder: boolean
          username: string
        }
        Insert: {
          created_at?: string
          display_name: string
          first_seen_anniversary_at?: string | null
          id: string
          is_builder?: boolean
          username: string
        }
        Update: {
          created_at?: string
          display_name?: string
          first_seen_anniversary_at?: string | null
          id?: string
          is_builder?: boolean
          username?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      email_for_username: { Args: { p_username: string }; Returns: string }
      is_builder: { Args: never; Returns: boolean }
    }
    Enums: {
      anniversary_section:
        | "letter"
        | "reason"
        | "favorite_moment"
        | "looking_forward"
        | "trip"
        | "greeting"
      event_category: "birthday" | "anniversary" | "holiday" | "trip" | "other"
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
      anniversary_section: [
        "letter",
        "reason",
        "favorite_moment",
        "looking_forward",
        "trip",
        "greeting",
      ],
      event_category: ["birthday", "anniversary", "holiday", "trip", "other"],
    },
  },
} as const
