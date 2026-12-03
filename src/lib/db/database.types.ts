export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      attempt_answers: {
        Row: {
          attempt_id: string;
          awarded_marks: number | null;
          id: string;
          is_correct: boolean | null;
          is_marked_for_review: boolean;
          question_id: string;
          selected_option: string | null;
          updated_at: string;
        };
        Insert: {
          attempt_id: string;
          awarded_marks?: number | null;
          id?: string;
          is_correct?: boolean | null;
          is_marked_for_review?: boolean;
          question_id: string;
          selected_option?: string | null;
          updated_at?: string;
        };
        Update: {
          attempt_id?: string;
          awarded_marks?: number | null;
          id?: string;
          is_correct?: boolean | null;
          is_marked_for_review?: boolean;
          question_id?: string;
          selected_option?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attempt_answers_attempt_id_fkey";
            columns: ["attempt_id"];
            isOneToOne: false;
            referencedRelation: "exam_attempts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attempt_answers_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
        ];
      };
      attempt_question_snapshots: {
        Row: {
          attempt_id: string;
          correct_option_snapshot: string;
          display_order: number;
          explanation_snapshot: string | null;
          id: string;
          image_url_snapshot: string | null;
          option_order: NonNullable<Json>;
          options_snapshot: NonNullable<Json>;
          question_id: string;
          question_text_snapshot: string;
          tag_snapshot: string | null;
        };
        Insert: {
          attempt_id: string;
          correct_option_snapshot: string;
          display_order: number;
          explanation_snapshot?: string | null;
          id?: string;
          image_url_snapshot?: string | null;
          option_order: NonNullable<Json>;
          options_snapshot: NonNullable<Json>;
          question_id: string;
          question_text_snapshot: string;
          tag_snapshot?: string | null;
        };
        Update: {
          attempt_id?: string;
          correct_option_snapshot?: string;
          display_order?: number;
          explanation_snapshot?: string | null;
          id?: string;
          image_url_snapshot?: string | null;
          option_order?: NonNullable<Json>;
          options_snapshot?: NonNullable<Json>;
          question_id?: string;
          question_text_snapshot?: string;
          tag_snapshot?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "attempt_question_snapshots_attempt_id_fkey";
            columns: ["attempt_id"];
            isOneToOne: false;
            referencedRelation: "exam_attempts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attempt_question_snapshots_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_user_id: string | null;
          created_at: string;
          entity_id: string | null;
          entity_type: string;
          id: string;
          metadata: Json | null;
        };
        Insert: {
          action: string;
          actor_user_id?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type: string;
          id?: string;
          metadata?: Json | null;
        };
        Update: {
          action?: string;
          actor_user_id?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string;
          id?: string;
          metadata?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_user_id_fkey";
            columns: ["actor_user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      exam_attempts: {
        Row: {
          attempt_type: Database["public"]["Enums"]["attempt_type"];
          correct_count: number | null;
          created_at: string;
          draft_revision: number;
          draft_updated_at: string | null;
          exam_id: string;
          expires_at: string;
          final_score: number | null;
          id: string;
          skipped_count: number | null;
          started_at: string;
          status: Database["public"]["Enums"]["attempt_status"];
          submit_idempotency_key: string | null;
          submitted_at: string | null;
          total_marks: number;
          user_id: string;
          wrong_count: number | null;
        };
        Insert: {
          attempt_type: Database["public"]["Enums"]["attempt_type"];
          correct_count?: number | null;
          created_at?: string;
          draft_revision?: number;
          draft_updated_at?: string | null;
          exam_id: string;
          expires_at: string;
          final_score?: number | null;
          id?: string;
          skipped_count?: number | null;
          started_at?: string;
          status?: Database["public"]["Enums"]["attempt_status"];
          submit_idempotency_key?: string | null;
          submitted_at?: string | null;
          total_marks: number;
          user_id: string;
          wrong_count?: number | null;
        };
        Update: {
          attempt_type?: Database["public"]["Enums"]["attempt_type"];
          correct_count?: number | null;
          created_at?: string;
          draft_revision?: number;
          draft_updated_at?: string | null;
          exam_id?: string;
          expires_at?: string;
          final_score?: number | null;
          id?: string;
          skipped_count?: number | null;
          started_at?: string;
          status?: Database["public"]["Enums"]["attempt_status"];
          submit_idempotency_key?: string | null;
          submitted_at?: string | null;
          total_marks?: number;
          user_id?: string;
          wrong_count?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "exam_attempts_exam_id_fkey";
            columns: ["exam_id"];
            isOneToOne: false;
            referencedRelation: "exams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exam_attempts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      exam_imports: {
        Row: {
          created_at: string;
          error_rows: number;
          exam_id: string;
          id: string;
          original_filename: string;
          total_rows: number;
          uploaded_by: string | null;
          valid_rows: number;
        };
        Insert: {
          created_at?: string;
          error_rows: number;
          exam_id: string;
          id?: string;
          original_filename: string;
          total_rows: number;
          uploaded_by?: string | null;
          valid_rows: number;
        };
        Update: {
          created_at?: string;
          error_rows?: number;
          exam_id?: string;
          id?: string;
          original_filename?: string;
          total_rows?: number;
          uploaded_by?: string | null;
          valid_rows?: number;
        };
        Relationships: [
          {
            foreignKeyName: "exam_imports_exam_id_fkey";
            columns: ["exam_id"];
            isOneToOne: false;
            referencedRelation: "exams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exam_imports_uploaded_by_fkey";
            columns: ["uploaded_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      exams: {
        Row: {
          category: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          duration_minutes: number;
          id: string;
          instructions: string | null;
          live_end_at: string;
          live_start_at: string;
          marks_per_question: number;
          negative_mark_value: number;
          negative_marking_enabled: boolean;
          published_at: string | null;
          result_policy: Database["public"]["Enums"]["result_policy"];
          result_release_at: string | null;
          shuffle_options: boolean;
          shuffle_questions: boolean;
          slug: string;
          status: Database["public"]["Enums"]["exam_status"];
          syllabus: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          category?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          duration_minutes: number;
          id?: string;
          instructions?: string | null;
          live_end_at: string;
          live_start_at: string;
          marks_per_question?: number;
          negative_mark_value?: number;
          negative_marking_enabled?: boolean;
          published_at?: string | null;
          result_policy?: Database["public"]["Enums"]["result_policy"];
          result_release_at?: string | null;
          shuffle_options?: boolean;
          shuffle_questions?: boolean;
          slug: string;
          status?: Database["public"]["Enums"]["exam_status"];
          syllabus?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          category?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          duration_minutes?: number;
          id?: string;
          instructions?: string | null;
          live_end_at?: string;
          live_start_at?: string;
          marks_per_question?: number;
          negative_mark_value?: number;
          negative_marking_enabled?: boolean;
          published_at?: string | null;
          result_policy?: Database["public"]["Enums"]["result_policy"];
          result_release_at?: string | null;
          shuffle_options?: boolean;
          shuffle_questions?: boolean;
          slug?: string;
          status?: Database["public"]["Enums"]["exam_status"];
          syllabus?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "exams_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      notices: {
        Row: {
          body: string;
          created_at: string;
          created_by: string | null;
          ends_at: string | null;
          id: string;
          is_active: boolean;
          starts_at: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          body: string;
          created_at?: string;
          created_by?: string | null;
          ends_at?: string | null;
          id?: string;
          is_active?: boolean;
          starts_at?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          created_by?: string | null;
          ends_at?: string | null;
          id?: string;
          is_active?: boolean;
          starts_at?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notices_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      questions: {
        Row: {
          correct_option: string;
          created_at: string;
          exam_id: string;
          explanation: string | null;
          id: string;
          image_url: string | null;
          option_a: string;
          option_b: string;
          option_c: string;
          option_d: string;
          question_text: string;
          sort_order: number;
          tag: string | null;
          updated_at: string;
        };
        Insert: {
          correct_option: string;
          created_at?: string;
          exam_id: string;
          explanation?: string | null;
          id?: string;
          image_url?: string | null;
          option_a: string;
          option_b: string;
          option_c: string;
          option_d: string;
          question_text: string;
          sort_order: number;
          tag?: string | null;
          updated_at?: string;
        };
        Update: {
          correct_option?: string;
          created_at?: string;
          exam_id?: string;
          explanation?: string | null;
          id?: string;
          image_url?: string | null;
          option_a?: string;
          option_b?: string;
          option_c?: string;
          option_d?: string;
          question_text?: string;
          sort_order?: number;
          tag?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "questions_exam_id_fkey";
            columns: ["exam_id"];
            isOneToOne: false;
            referencedRelation: "exams";
            referencedColumns: ["id"];
          },
        ];
      };
      users: {
        Row: {
          active_session_id: string | null;
          created_at: string;
          id: string;
          is_blocked: boolean;
          name: string;
          password_hash: string;
          phone: string;
          role: Database["public"]["Enums"]["user_role"];
          updated_at: string;
        };
        Insert: {
          active_session_id?: string | null;
          created_at?: string;
          id?: string;
          is_blocked?: boolean;
          name: string;
          password_hash: string;
          phone: string;
          role?: Database["public"]["Enums"]["user_role"];
          updated_at?: string;
        };
        Update: {
          active_session_id?: string | null;
          created_at?: string;
          id?: string;
          is_blocked?: boolean;
          name?: string;
          password_hash?: string;
          phone?: string;
          role?: Database["public"]["Enums"]["user_role"];
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      attempt_status:
        | "IN_PROGRESS"
        | "SUBMITTED"
        | "AUTO_SUBMITTED"
        | "EXPIRED"
        | "VOIDED";
      attempt_type: "OFFICIAL_LIVE" | "PRACTICE";
      exam_status: "DRAFT" | "PUBLISHED" | "CANCELLED";
      result_policy: "IMMEDIATE_AFTER_END" | "CUSTOM_TIME";
      user_role: "STUDENT" | "INSTRUCTOR" | "ADMIN";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
