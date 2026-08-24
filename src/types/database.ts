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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      achievement_proofs: {
        Row: {
          checkin_id: string | null
          id: string
          photo_url: string | null
          proof_type: string
          reviewed_at: string | null
          status: string
          submitted_at: string
          user_achievement_id: string
          verified_by_doctor_id: string | null
        }
        Insert: {
          checkin_id?: string | null
          id?: string
          photo_url?: string | null
          proof_type: string
          reviewed_at?: string | null
          status?: string
          submitted_at?: string
          user_achievement_id: string
          verified_by_doctor_id?: string | null
        }
        Update: {
          checkin_id?: string | null
          id?: string
          photo_url?: string | null
          proof_type?: string
          reviewed_at?: string | null
          status?: string
          submitted_at?: string
          user_achievement_id?: string
          verified_by_doctor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "achievement_proofs_checkin_id_fkey"
            columns: ["checkin_id"]
            isOneToOne: false
            referencedRelation: "daily_checkins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "achievement_proofs_user_achievement_id_fkey"
            columns: ["user_achievement_id"]
            isOneToOne: false
            referencedRelation: "user_achievements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "achievement_proofs_verified_by_doctor_id_fkey"
            columns: ["verified_by_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "achievement_proofs_verified_by_doctor_id_fkey"
            columns: ["verified_by_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "achievement_proofs_verified_by_doctor_id_fkey"
            columns: ["verified_by_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      achievements: {
        Row: {
          category: string
          celebration: string
          condition_json: Json
          description: string
          difficulty: string
          icon: string
          id: string
          is_hidden: boolean
          prerequisite_slug: string | null
          proof_type: string
          requires_proof: boolean
          reward_json: Json | null
          slug: string
          sort_order: number
          title: string
          xp_reward: number
        }
        Insert: {
          category: string
          celebration: string
          condition_json: Json
          description: string
          difficulty: string
          icon: string
          id?: string
          is_hidden?: boolean
          prerequisite_slug?: string | null
          proof_type?: string
          requires_proof?: boolean
          reward_json?: Json | null
          slug: string
          sort_order?: number
          title: string
          xp_reward?: number
        }
        Update: {
          category?: string
          celebration?: string
          condition_json?: Json
          description?: string
          difficulty?: string
          icon?: string
          id?: string
          is_hidden?: boolean
          prerequisite_slug?: string | null
          proof_type?: string
          requires_proof?: boolean
          reward_json?: Json | null
          slug?: string
          sort_order?: number
          title?: string
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "achievements_prerequisite_fk"
            columns: ["prerequisite_slug"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["slug"]
          },
        ]
      }
      admin_alerts: {
        Row: {
          created_at: string
          dismissed_at: string | null
          dismissed_by: string | null
          id: number
          kind: string
          message: string
          payload: Json | null
          severity: string
        }
        Insert: {
          created_at?: string
          dismissed_at?: string | null
          dismissed_by?: string | null
          id?: number
          kind: string
          message: string
          payload?: Json | null
          severity?: string
        }
        Update: {
          created_at?: string
          dismissed_at?: string | null
          dismissed_by?: string | null
          id?: number
          kind?: string
          message?: string
          payload?: Json | null
          severity?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_alerts_dismissed_by_fkey"
            columns: ["dismissed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_webhook_events: {
        Row: {
          created_at: string
          event_id: string
          event_type: string
          id: string
          payload_hash: string | null
          processed_at: string
          provider: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          event_id: string
          event_type: string
          id?: string
          payload_hash?: string | null
          processed_at?: string
          provider: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          event_id?: string
          event_type?: string
          id?: string
          payload_hash?: string | null
          processed_at?: string
          provider?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      agent_knowledge: {
        Row: {
          content: string
          created_at: string
          embedding: string | null
          id: number
          source_url: string | null
          tier_visibility: string[]
          topic: string
          updated_at: string
          validated_at: string | null
          validated_by: string | null
        }
        Insert: {
          content: string
          created_at?: string
          embedding?: string | null
          id?: number
          source_url?: string | null
          tier_visibility?: string[]
          topic: string
          updated_at?: string
          validated_at?: string | null
          validated_by?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          embedding?: string | null
          id?: number
          source_url?: string | null
          tier_visibility?: string[]
          topic?: string
          updated_at?: string
          validated_at?: string | null
          validated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_knowledge_validated_by_fkey"
            columns: ["validated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_response_cache: {
        Row: {
          created_at: string
          embedding: string | null
          hit_count: number
          id: number
          query_hash: string
          query_normalized: string
          response: string
          ttl_until: string
        }
        Insert: {
          created_at?: string
          embedding?: string | null
          hit_count?: number
          id?: number
          query_hash: string
          query_normalized: string
          response: string
          ttl_until: string
        }
        Update: {
          created_at?: string
          embedding?: string | null
          hit_count?: number
          id?: number
          query_hash?: string
          query_normalized?: string
          response?: string
          ttl_until?: string
        }
        Relationships: []
      }
      agent_runs: {
        Row: {
          approvals_created: number
          created_at: string
          doctor_agent_id: string
          error_message: string | null
          finished_at: string | null
          id: string
          llm_cost_usd: number | null
          llm_tokens_input: number | null
          llm_tokens_output: number | null
          output_json: Json | null
          started_at: string
          status: string
        }
        Insert: {
          approvals_created?: number
          created_at?: string
          doctor_agent_id: string
          error_message?: string | null
          finished_at?: string | null
          id?: string
          llm_cost_usd?: number | null
          llm_tokens_input?: number | null
          llm_tokens_output?: number | null
          output_json?: Json | null
          started_at?: string
          status: string
        }
        Update: {
          approvals_created?: number
          created_at?: string
          doctor_agent_id?: string
          error_message?: string | null
          finished_at?: string | null
          id?: string
          llm_cost_usd?: number | null
          llm_tokens_input?: number | null
          llm_tokens_output?: number | null
          output_json?: Json | null
          started_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_runs_doctor_agent_id_fkey"
            columns: ["doctor_agent_id"]
            isOneToOne: false
            referencedRelation: "doctor_agents"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_templates: {
        Row: {
          category: string
          config_schema: Json
          created_at: string
          default_schedule: Json
          description: string
          is_premium: boolean
          kind: string
          name: string
          specialty: string
        }
        Insert: {
          category: string
          config_schema?: Json
          created_at?: string
          default_schedule?: Json
          description: string
          is_premium?: boolean
          kind: string
          name: string
          specialty: string
        }
        Update: {
          category?: string
          config_schema?: Json
          created_at?: string
          default_schedule?: Json
          description?: string
          is_premium?: boolean
          kind?: string
          name?: string
          specialty?: string
        }
        Relationships: []
      }
      ai_plan_errors: {
        Row: {
          created_at: string
          error_kind: string
          error_message: string | null
          id: string
          latency_ms: number | null
          patient_id: string | null
          prompt_version: string | null
          raw_response: string | null
          tokens_in: number | null
          tokens_out: number | null
        }
        Insert: {
          created_at?: string
          error_kind: string
          error_message?: string | null
          id?: string
          latency_ms?: number | null
          patient_id?: string | null
          prompt_version?: string | null
          raw_response?: string | null
          tokens_in?: number | null
          tokens_out?: number | null
        }
        Update: {
          created_at?: string
          error_kind?: string
          error_message?: string | null
          id?: string
          latency_ms?: number | null
          patient_id?: string | null
          prompt_version?: string | null
          raw_response?: string | null
          tokens_in?: number | null
          tokens_out?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_plan_errors_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_events: {
        Row: {
          created_at: string
          event_name: string
          id: string
          patient_id: string | null
          profile_id: string | null
          props_json: Json
        }
        Insert: {
          created_at?: string
          event_name: string
          id?: string
          patient_id?: string | null
          profile_id?: string | null
          props_json?: Json
        }
        Update: {
          created_at?: string
          event_name?: string
          id?: string
          patient_id?: string | null
          profile_id?: string | null
          props_json?: Json
        }
        Relationships: [
          {
            foreignKeyName: "analytics_events_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analytics_events_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      anamneses: {
        Row: {
          allergies: string | null
          chief_complaint: string | null
          created_at: string
          doctor_id: string | null
          family_history: string | null
          food_aversions: string | null
          food_preferences: string | null
          habits_alcohol: string | null
          habits_physical_activity: string | null
          habits_sleep: string | null
          habits_smoking: string | null
          id: string
          intestinal_function: string | null
          meal_times: string | null
          medications: string | null
          menstrual_cycle: string | null
          observations: string | null
          patient_id: string
          personal_history: string | null
          recorded_at: string
          supplements_used: string | null
          updated_at: string
          urinary_function: string | null
          water_intake_liters: number | null
        }
        Insert: {
          allergies?: string | null
          chief_complaint?: string | null
          created_at?: string
          doctor_id?: string | null
          family_history?: string | null
          food_aversions?: string | null
          food_preferences?: string | null
          habits_alcohol?: string | null
          habits_physical_activity?: string | null
          habits_sleep?: string | null
          habits_smoking?: string | null
          id?: string
          intestinal_function?: string | null
          meal_times?: string | null
          medications?: string | null
          menstrual_cycle?: string | null
          observations?: string | null
          patient_id: string
          personal_history?: string | null
          recorded_at?: string
          supplements_used?: string | null
          updated_at?: string
          urinary_function?: string | null
          water_intake_liters?: number | null
        }
        Update: {
          allergies?: string | null
          chief_complaint?: string | null
          created_at?: string
          doctor_id?: string | null
          family_history?: string | null
          food_aversions?: string | null
          food_preferences?: string | null
          habits_alcohol?: string | null
          habits_physical_activity?: string | null
          habits_sleep?: string | null
          habits_smoking?: string | null
          id?: string
          intestinal_function?: string | null
          meal_times?: string | null
          medications?: string | null
          menstrual_cycle?: string | null
          observations?: string | null
          patient_id?: string
          personal_history?: string | null
          recorded_at?: string
          supplements_used?: string | null
          updated_at?: string
          urinary_function?: string | null
          water_intake_liters?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "anamneses_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "anamneses_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anamneses_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anamneses_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      apex_admin_notes: {
        Row: {
          content: string
          created_at: string
          id: string
          profile_id: string
          related_entity_id: string | null
          related_entity_type: string | null
          tags: string[]
          updated_at: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          profile_id: string
          related_entity_id?: string | null
          related_entity_type?: string | null
          tags?: string[]
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          profile_id?: string
          related_entity_id?: string | null
          related_entity_type?: string | null
          tags?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apex_admin_notes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      apex_admin_reminders: {
        Row: {
          completed_at: string | null
          content: string
          created_at: string
          due_at: string | null
          id: string
          profile_id: string
          related_entity_id: string | null
          related_entity_type: string | null
        }
        Insert: {
          completed_at?: string | null
          content: string
          created_at?: string
          due_at?: string | null
          id?: string
          profile_id: string
          related_entity_id?: string | null
          related_entity_type?: string | null
        }
        Update: {
          completed_at?: string | null
          content?: string
          created_at?: string
          due_at?: string | null
          id?: string
          profile_id?: string
          related_entity_id?: string | null
          related_entity_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apex_admin_reminders_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      apex_audit: {
        Row: {
          created_at: string
          doctor_id: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          patient_id: string | null
          profile_id: string | null
          result_text: string | null
          role: string | null
          scope: string
          success: boolean
          tool_input: Json
          tool_name: string
        }
        Insert: {
          created_at?: string
          doctor_id?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          patient_id?: string | null
          profile_id?: string | null
          result_text?: string | null
          role?: string | null
          scope?: string
          success?: boolean
          tool_input: Json
          tool_name: string
        }
        Update: {
          created_at?: string
          doctor_id?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          patient_id?: string | null
          profile_id?: string | null
          result_text?: string | null
          role?: string | null
          scope?: string
          success?: boolean
          tool_input?: Json
          tool_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "apex_audit_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "apex_audit_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apex_audit_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apex_audit_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apex_audit_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      apex_chat_usage: {
        Row: {
          date: string
          doctor_id: string
          message_count: number
        }
        Insert: {
          date: string
          doctor_id: string
          message_count?: number
        }
        Update: {
          date?: string
          doctor_id?: string
          message_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "apex_chat_usage_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "apex_chat_usage_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apex_chat_usage_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      apex_daily_insights: {
        Row: {
          content: string
          generated_at: string
          id: string
          invalidated_at: string | null
          kind: string
          patient_id: string
          valid_for_date: string
        }
        Insert: {
          content: string
          generated_at?: string
          id?: string
          invalidated_at?: string | null
          kind: string
          patient_id: string
          valid_for_date: string
        }
        Update: {
          content?: string
          generated_at?: string
          id?: string
          invalidated_at?: string | null
          kind?: string
          patient_id?: string
          valid_for_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "apex_daily_insights_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      apex_delivery_preferences: {
        Row: {
          email_enabled: boolean
          inapp_enabled: boolean
          patient_id: string
          quiet_hours_end: string
          quiet_hours_start: string
          timezone: string
          updated_at: string
          whatsapp_enabled: boolean
        }
        Insert: {
          email_enabled?: boolean
          inapp_enabled?: boolean
          patient_id: string
          quiet_hours_end?: string
          quiet_hours_start?: string
          timezone?: string
          updated_at?: string
          whatsapp_enabled?: boolean
        }
        Update: {
          email_enabled?: boolean
          inapp_enabled?: boolean
          patient_id?: string
          quiet_hours_end?: string
          quiet_hours_start?: string
          timezone?: string
          updated_at?: string
          whatsapp_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "apex_delivery_preferences_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: true
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      apex_knowledge_chunks: {
        Row: {
          category: string
          chunk_idx: number
          content: string
          content_hash: string
          created_at: string
          embedding: string | null
          id: string
          level: string
          slug: string
          sources: string[]
          tags: string[]
          title: string
        }
        Insert: {
          category: string
          chunk_idx: number
          content: string
          content_hash: string
          created_at?: string
          embedding?: string | null
          id?: string
          level: string
          slug: string
          sources?: string[]
          tags?: string[]
          title: string
        }
        Update: {
          category?: string
          chunk_idx?: number
          content?: string
          content_hash?: string
          created_at?: string
          embedding?: string | null
          id?: string
          level?: string
          slug?: string
          sources?: string[]
          tags?: string[]
          title?: string
        }
        Relationships: []
      }
      apex_patient_memory: {
        Row: {
          archived_at: string | null
          content: string
          created_at: string
          created_by: string
          doctor_id: string
          expires_at: string | null
          id: string
          importance: number
          kind: string
          patient_id: string
          source_message: string | null
          tags: string[]
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          content: string
          created_at?: string
          created_by: string
          doctor_id: string
          expires_at?: string | null
          id?: string
          importance?: number
          kind: string
          patient_id: string
          source_message?: string | null
          tags?: string[]
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          content?: string
          created_at?: string
          created_by?: string
          doctor_id?: string
          expires_at?: string | null
          id?: string
          importance?: number
          kind?: string
          patient_id?: string
          source_message?: string | null
          tags?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apex_patient_memory_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "apex_patient_memory_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apex_patient_memory_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apex_patient_memory_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      apex_proactive_actions: {
        Row: {
          action_type: string
          after_json: Json
          applied_at: string
          before_json: Json
          event_id: string
          id: string
          patient_id: string
          reason: string
          target_ref: string
          undo_deadline: string
          undone_at: string | null
        }
        Insert: {
          action_type: string
          after_json: Json
          applied_at?: string
          before_json: Json
          event_id: string
          id?: string
          patient_id: string
          reason: string
          target_ref: string
          undo_deadline: string
          undone_at?: string | null
        }
        Update: {
          action_type?: string
          after_json?: Json
          applied_at?: string
          before_json?: Json
          event_id?: string
          id?: string
          patient_id?: string
          reason?: string
          target_ref?: string
          undo_deadline?: string
          undone_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apex_proactive_actions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "apex_proactive_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apex_proactive_actions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      apex_proactive_events: {
        Row: {
          body: string
          channels: string[]
          created_at: string
          cta_href: string | null
          cta_label: string | null
          delivered_at: string | null
          dismissed_at: string | null
          id: string
          patient_id: string
          payload_json: Json
          scheduled_at: string
          seen_at: string | null
          severity: string
          status: string
          surface: string
          title: string
          trigger_type: string
        }
        Insert: {
          body: string
          channels?: string[]
          created_at?: string
          cta_href?: string | null
          cta_label?: string | null
          delivered_at?: string | null
          dismissed_at?: string | null
          id?: string
          patient_id: string
          payload_json?: Json
          scheduled_at?: string
          seen_at?: string | null
          severity: string
          status?: string
          surface: string
          title: string
          trigger_type: string
        }
        Update: {
          body?: string
          channels?: string[]
          created_at?: string
          cta_href?: string | null
          cta_label?: string | null
          delivered_at?: string | null
          dismissed_at?: string | null
          id?: string
          patient_id?: string
          payload_json?: Json
          scheduled_at?: string
          seen_at?: string | null
          severity?: string
          status?: string
          surface?: string
          title?: string
          trigger_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "apex_proactive_events_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      api_tokens: {
        Row: {
          created_at: string
          doctor_id: string
          id: string
          last_used_at: string | null
          name: string
          prefix: string
          revoked_at: string | null
          scopes: string[]
          token_hash: string
        }
        Insert: {
          created_at?: string
          doctor_id: string
          id?: string
          last_used_at?: string | null
          name: string
          prefix: string
          revoked_at?: string | null
          scopes?: string[]
          token_hash: string
        }
        Update: {
          created_at?: string
          doctor_id?: string
          id?: string
          last_used_at?: string | null
          name?: string
          prefix?: string
          revoked_at?: string | null
          scopes?: string[]
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_tokens_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "api_tokens_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_tokens_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      app_updates: {
        Row: {
          active: boolean
          audience: string
          badge: string | null
          body: string
          created_at: string
          cta_href: string | null
          cta_label: string | null
          id: string
          published_at: string
          title: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          audience?: string
          badge?: string | null
          body: string
          created_at?: string
          cta_href?: string | null
          cta_label?: string | null
          id?: string
          published_at?: string
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          audience?: string
          badge?: string | null
          body?: string
          created_at?: string
          cta_href?: string | null
          cta_label?: string | null
          id?: string
          published_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      appointments: {
        Row: {
          acquisition_source: string
          attributed_content_id: string | null
          attributed_content_kind: string | null
          attributed_source: string | null
          created_at: string
          doctor_id: string
          id: string
          notes: string | null
          patient_id: string
          review_request_expires_at: string | null
          review_request_sent_at: string | null
          review_request_token: string | null
          slot_id: string | null
          status: string
          type: string
          updated_at: string
        }
        Insert: {
          acquisition_source?: string
          attributed_content_id?: string | null
          attributed_content_kind?: string | null
          attributed_source?: string | null
          created_at?: string
          doctor_id: string
          id?: string
          notes?: string | null
          patient_id: string
          review_request_expires_at?: string | null
          review_request_sent_at?: string | null
          review_request_token?: string | null
          slot_id?: string | null
          status?: string
          type: string
          updated_at?: string
        }
        Update: {
          acquisition_source?: string
          attributed_content_id?: string | null
          attributed_content_kind?: string | null
          attributed_source?: string | null
          created_at?: string
          doctor_id?: string
          id?: string
          notes?: string | null
          patient_id?: string
          review_request_expires_at?: string | null
          review_request_sent_at?: string | null
          review_request_token?: string | null
          slot_id?: string | null
          status?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "appointments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "available_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      assignment_waitlist: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          patient_id: string
          payment_id: string | null
          reason: string
          resolved_at: string | null
          resolved_doctor_id: string | null
          tier: string
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          patient_id: string
          payment_id?: string | null
          reason: string
          resolved_at?: string | null
          resolved_doctor_id?: string | null
          tier: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          patient_id?: string
          payment_id?: string | null
          reason?: string
          resolved_at?: string | null
          resolved_doctor_id?: string | null
          tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_waitlist_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_waitlist_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_waitlist_resolved_doctor_id_fkey"
            columns: ["resolved_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "assignment_waitlist_resolved_doctor_id_fkey"
            columns: ["resolved_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_waitlist_resolved_doctor_id_fkey"
            columns: ["resolved_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      available_slots: {
        Row: {
          created_at: string
          date: string
          doctor_id: string
          duration_min: number
          id: string
          is_available: boolean
          time: string
        }
        Insert: {
          created_at?: string
          date: string
          doctor_id: string
          duration_min?: number
          id?: string
          is_available?: boolean
          time: string
        }
        Update: {
          created_at?: string
          date?: string
          doctor_id?: string
          duration_min?: number
          id?: string
          is_available?: boolean
          time?: string
        }
        Relationships: [
          {
            foreignKeyName: "available_slots_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "available_slots_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "available_slots_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      body_compositions: {
        Row: {
          arm_cm: number | null
          bmi: number | null
          body_fat_pct: number | null
          calf_cm: number | null
          chest_cm: number | null
          forearm_cm: number | null
          height_cm: number | null
          hip_cm: number | null
          id: string
          method: string | null
          muscle_mass_kg: number | null
          neck_cm: number | null
          notes: string | null
          patient_id: string
          recorded_at: string
          recorded_by: string
          skinfold_abdominal_mm: number | null
          skinfold_biceps_mm: number | null
          skinfold_calf_mm: number | null
          skinfold_subscapular_mm: number | null
          skinfold_suprailiac_mm: number | null
          skinfold_thigh_mm: number | null
          skinfold_triceps_mm: number | null
          thigh_cm: number | null
          visceral_fat_level: number | null
          waist_cm: number | null
          weight_kg: number | null
        }
        Insert: {
          arm_cm?: number | null
          bmi?: number | null
          body_fat_pct?: number | null
          calf_cm?: number | null
          chest_cm?: number | null
          forearm_cm?: number | null
          height_cm?: number | null
          hip_cm?: number | null
          id?: string
          method?: string | null
          muscle_mass_kg?: number | null
          neck_cm?: number | null
          notes?: string | null
          patient_id: string
          recorded_at?: string
          recorded_by: string
          skinfold_abdominal_mm?: number | null
          skinfold_biceps_mm?: number | null
          skinfold_calf_mm?: number | null
          skinfold_subscapular_mm?: number | null
          skinfold_suprailiac_mm?: number | null
          skinfold_thigh_mm?: number | null
          skinfold_triceps_mm?: number | null
          thigh_cm?: number | null
          visceral_fat_level?: number | null
          waist_cm?: number | null
          weight_kg?: number | null
        }
        Update: {
          arm_cm?: number | null
          bmi?: number | null
          body_fat_pct?: number | null
          calf_cm?: number | null
          chest_cm?: number | null
          forearm_cm?: number | null
          height_cm?: number | null
          hip_cm?: number | null
          id?: string
          method?: string | null
          muscle_mass_kg?: number | null
          neck_cm?: number | null
          notes?: string | null
          patient_id?: string
          recorded_at?: string
          recorded_by?: string
          skinfold_abdominal_mm?: number | null
          skinfold_biceps_mm?: number | null
          skinfold_calf_mm?: number | null
          skinfold_subscapular_mm?: number | null
          skinfold_suprailiac_mm?: number | null
          skinfold_thigh_mm?: number | null
          skinfold_triceps_mm?: number | null
          thigh_cm?: number | null
          visceral_fat_level?: number | null
          waist_cm?: number | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "body_compositions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "body_compositions_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "body_compositions_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "body_compositions_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      challenges: {
        Row: {
          active: boolean
          created_at: string
          description: string
          icon: string
          id: string
          metric: string
          reward_xp: number
          scope: string
          slug: string
          sort_order: number
          target_value: number
          title: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          description: string
          icon: string
          id?: string
          metric: string
          reward_xp?: number
          scope: string
          slug: string
          sort_order?: number
          target_value: number
          title: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string
          icon?: string
          id?: string
          metric?: string
          reward_xp?: number
          scope?: string
          slug?: string
          sort_order?: number
          target_value?: number
          title?: string
        }
        Relationships: []
      }
      chat_histories: {
        Row: {
          content: string
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          patient_id: string
          role: string
        }
        Insert: {
          content: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          patient_id: string
          role: string
        }
        Update: {
          content?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          patient_id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_histories_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      clinico_widget_messages: {
        Row: {
          content: Json
          created_at: string
          id: string
          role: string
          session_id: string
        }
        Insert: {
          content: Json
          created_at?: string
          id?: string
          role: string
          session_id: string
        }
        Update: {
          content?: Json
          created_at?: string
          id?: string
          role?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinico_widget_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "clinico_widget_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      clinico_widget_sessions: {
        Row: {
          agent_email: string
          agent_role: string
          chatwoot_conversation_id: number
          created_at: string
          id: string
          last_active_at: string
          patient_id: string | null
        }
        Insert: {
          agent_email: string
          agent_role: string
          chatwoot_conversation_id: number
          created_at?: string
          id?: string
          last_active_at?: string
          patient_id?: string | null
        }
        Update: {
          agent_email?: string
          agent_role?: string
          chatwoot_conversation_id?: number
          created_at?: string
          id?: string
          last_active_at?: string
          patient_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clinico_widget_sessions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      consent_records: {
        Row: {
          accepted_at: string
          document_type: string
          document_version: string
          id: string
          ip_address: string | null
          revoked_at: string | null
          terms_accepted: Json
          user_agent: string | null
          user_id: string
        }
        Insert: {
          accepted_at?: string
          document_type: string
          document_version: string
          id?: string
          ip_address?: string | null
          revoked_at?: string | null
          terms_accepted?: Json
          user_agent?: string | null
          user_id: string
        }
        Update: {
          accepted_at?: string
          document_type?: string
          document_version?: string
          id?: string
          ip_address?: string | null
          revoked_at?: string | null
          terms_accepted?: Json
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      consultations: {
        Row: {
          anamnesis_summary: string | null
          appointment_id: string | null
          attachments: Json | null
          body_fat_pct: number | null
          chief_complaint: string | null
          clinical_observations: string | null
          conduct: string | null
          consultation_date: string
          created_at: string
          doctor_id: string | null
          goals_text: string | null
          id: string
          next_steps: string | null
          patient_id: string
          type: string
          updated_at: string
          weight_kg: number | null
        }
        Insert: {
          anamnesis_summary?: string | null
          appointment_id?: string | null
          attachments?: Json | null
          body_fat_pct?: number | null
          chief_complaint?: string | null
          clinical_observations?: string | null
          conduct?: string | null
          consultation_date?: string
          created_at?: string
          doctor_id?: string | null
          goals_text?: string | null
          id?: string
          next_steps?: string | null
          patient_id: string
          type?: string
          updated_at?: string
          weight_kg?: number | null
        }
        Update: {
          anamnesis_summary?: string | null
          appointment_id?: string | null
          attachments?: Json | null
          body_fat_pct?: number | null
          chief_complaint?: string | null
          clinical_observations?: string | null
          conduct?: string | null
          consultation_date?: string
          created_at?: string
          doctor_id?: string | null
          goals_text?: string | null
          id?: string
          next_steps?: string | null
          patient_id?: string
          type?: string
          updated_at?: string
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "consultations_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "consultations_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      content_comments: {
        Row: {
          body: string
          content_id: string
          created_at: string
          hidden_at: string | null
          id: string
          parent_comment_id: string | null
          profile_id: string
          updated_at: string
        }
        Insert: {
          body: string
          content_id: string
          created_at?: string
          hidden_at?: string | null
          id?: string
          parent_comment_id?: string | null
          profile_id: string
          updated_at?: string
        }
        Update: {
          body?: string
          content_id?: string
          created_at?: string
          hidden_at?: string | null
          id?: string
          parent_comment_id?: string | null
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_comments_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "content_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_comments_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_interactions: {
        Row: {
          content_id: string
          created_at: string
          id: string
          kind: string
          metadata: Json | null
          user_id: string
        }
        Insert: {
          content_id: string
          created_at?: string
          id?: string
          kind: string
          metadata?: Json | null
          user_id: string
        }
        Update: {
          content_id?: string
          created_at?: string
          id?: string
          kind?: string
          metadata?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_interactions_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_interactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_item_tags: {
        Row: {
          content_id: string
          tag_id: string
        }
        Insert: {
          content_id: string
          tag_id: string
        }
        Update: {
          content_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_item_tags_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_item_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "content_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      content_items: {
        Row: {
          cover_url: string | null
          created_at: string
          creator_id: string | null
          description: string | null
          duration_s: number | null
          faixa: string
          id: string
          kind: string
          published_at: string | null
          slug: string
          status: string
          title: string
          trending_score: number
          updated_at: string
          video_poster_url: string | null
          video_url: string | null
          view_count: number
        }
        Insert: {
          cover_url?: string | null
          created_at?: string
          creator_id?: string | null
          description?: string | null
          duration_s?: number | null
          faixa?: string
          id?: string
          kind: string
          published_at?: string | null
          slug: string
          status?: string
          title: string
          trending_score?: number
          updated_at?: string
          video_poster_url?: string | null
          video_url?: string | null
          view_count?: number
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          creator_id?: string | null
          description?: string | null
          duration_s?: number | null
          faixa?: string
          id?: string
          kind?: string
          published_at?: string | null
          slug?: string
          status?: string
          title?: string
          trending_score?: number
          updated_at?: string
          video_poster_url?: string | null
          video_url?: string | null
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "content_items_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_items_creator_id_fkey_creator_profiles"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "creator_profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      content_recipe_details: {
        Row: {
          carb_g: number | null
          content_id: string
          diet_flags: string[]
          fat_g: number | null
          kcal: number | null
          meal_type: string | null
          prep_min: number | null
          protein_g: number | null
          servings: number
        }
        Insert: {
          carb_g?: number | null
          content_id: string
          diet_flags?: string[]
          fat_g?: number | null
          kcal?: number | null
          meal_type?: string | null
          prep_min?: number | null
          protein_g?: number | null
          servings?: number
        }
        Update: {
          carb_g?: number | null
          content_id?: string
          diet_flags?: string[]
          fat_g?: number | null
          kcal?: number | null
          meal_type?: string | null
          prep_min?: number | null
          protein_g?: number | null
          servings?: number
        }
        Relationships: [
          {
            foreignKeyName: "content_recipe_details_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: true
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
        ]
      }
      content_recipe_ingredients: {
        Row: {
          amount: string
          content_id: string
          food_name: string
          id: string
          position: number
          taco_code: string | null
        }
        Insert: {
          amount: string
          content_id: string
          food_name: string
          id?: string
          position: number
          taco_code?: string | null
        }
        Update: {
          amount?: string
          content_id?: string
          food_name?: string
          id?: string
          position?: number
          taco_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "content_recipe_ingredients_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
        ]
      }
      content_recipe_steps: {
        Row: {
          content_id: string
          id: string
          position: number
          text: string
        }
        Insert: {
          content_id: string
          id?: string
          position: number
          text: string
        }
        Update: {
          content_id?: string
          id?: string
          position?: number
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_recipe_steps_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
        ]
      }
      content_tags: {
        Row: {
          id: string
          kind_scope: string[]
          label: string
          slug: string
        }
        Insert: {
          id?: string
          kind_scope: string[]
          label: string
          slug: string
        }
        Update: {
          id?: string
          kind_scope?: string[]
          label?: string
          slug?: string
        }
        Relationships: []
      }
      content_utility_responses: {
        Row: {
          add_to_plan_interaction_id: string | null
          content_id: string
          created_at: string
          id: string
          response: string
          user_id: string
        }
        Insert: {
          add_to_plan_interaction_id?: string | null
          content_id: string
          created_at?: string
          id?: string
          response: string
          user_id: string
        }
        Update: {
          add_to_plan_interaction_id?: string | null
          content_id?: string
          created_at?: string
          id?: string
          response?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_utility_responses_add_to_plan_interaction_id_fkey"
            columns: ["add_to_plan_interaction_id"]
            isOneToOne: false
            referencedRelation: "content_interactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_utility_responses_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_utility_responses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_video_details: {
        Row: {
          content_id: string
          created_at: string
          duration_seconds: number | null
          file_size_bytes: number | null
          height_px: number | null
          storage_path: string
          thumbnail_url: string | null
          width_px: number | null
        }
        Insert: {
          content_id: string
          created_at?: string
          duration_seconds?: number | null
          file_size_bytes?: number | null
          height_px?: number | null
          storage_path: string
          thumbnail_url?: string | null
          width_px?: number | null
        }
        Update: {
          content_id?: string
          created_at?: string
          duration_seconds?: number | null
          file_size_bytes?: number | null
          height_px?: number | null
          storage_path?: string
          thumbnail_url?: string | null
          width_px?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "content_video_details_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: true
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
        ]
      }
      content_workout_details: {
        Row: {
          content_id: string
          difficulty: string | null
          duration_min: number
          equipment: string | null
          muscle_groups: string[]
          total_sets: number | null
        }
        Insert: {
          content_id: string
          difficulty?: string | null
          duration_min: number
          equipment?: string | null
          muscle_groups: string[]
          total_sets?: number | null
        }
        Update: {
          content_id?: string
          difficulty?: string | null
          duration_min?: number
          equipment?: string | null
          muscle_groups?: string[]
          total_sets?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "content_workout_details_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: true
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
        ]
      }
      content_workout_exercises: {
        Row: {
          content_id: string
          id: string
          name: string
          notes: string | null
          position: number
          reps: string | null
          rest_s: number | null
          sets: number | null
        }
        Insert: {
          content_id: string
          id?: string
          name: string
          notes?: string | null
          position: number
          reps?: string | null
          rest_s?: number | null
          sets?: number | null
        }
        Update: {
          content_id?: string
          id?: string
          name?: string
          notes?: string | null
          position?: number
          reps?: string | null
          rest_s?: number | null
          sets?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "content_workout_exercises_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_redemptions: {
        Row: {
          audience: string
          billing_period: string
          coupon_id: string
          discount_amount_cents: number
          final_amount_cents: number
          gross_amount_cents: number
          id: string
          payment_id: string | null
          profile_id: string
          redeemed_at: string
          tier: string
        }
        Insert: {
          audience: string
          billing_period: string
          coupon_id: string
          discount_amount_cents: number
          final_amount_cents: number
          gross_amount_cents: number
          id?: string
          payment_id?: string | null
          profile_id: string
          redeemed_at?: string
          tier: string
        }
        Update: {
          audience?: string
          billing_period?: string
          coupon_id?: string
          discount_amount_cents?: number
          final_amount_cents?: number
          gross_amount_cents?: number
          id?: string
          payment_id?: string | null
          profile_id?: string
          redeemed_at?: string
          tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_redemptions_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_redemptions_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_redemptions_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          active: boolean
          applies_to_audience: string[]
          applies_to_billing_period: string | null
          applies_to_tiers: string[]
          code: string
          created_at: string
          created_by: string | null
          discount_type: string
          discount_value: number
          expires_at: string | null
          id: string
          max_uses: number | null
          notes: string | null
          per_user_limit: number
          starts_at: string
          updated_at: string
          used_count: number
        }
        Insert: {
          active?: boolean
          applies_to_audience?: string[]
          applies_to_billing_period?: string | null
          applies_to_tiers?: string[]
          code: string
          created_at?: string
          created_by?: string | null
          discount_type: string
          discount_value: number
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          notes?: string | null
          per_user_limit?: number
          starts_at?: string
          updated_at?: string
          used_count?: number
        }
        Update: {
          active?: boolean
          applies_to_audience?: string[]
          applies_to_billing_period?: string | null
          applies_to_tiers?: string[]
          code?: string
          created_at?: string
          created_by?: string | null
          discount_type?: string
          discount_value?: number
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          notes?: string | null
          per_user_limit?: number
          starts_at?: string
          updated_at?: string
          used_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "coupons_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_follows: {
        Row: {
          created_at: string
          followee_profile_id: string
          follower_profile_id: string
        }
        Insert: {
          created_at?: string
          followee_profile_id: string
          follower_profile_id: string
        }
        Update: {
          created_at?: string
          followee_profile_id?: string
          follower_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_follows_followee_profile_id_fkey"
            columns: ["followee_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_follows_follower_profile_id_fkey"
            columns: ["follower_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_profiles: {
        Row: {
          bio: string | null
          created_at: string
          followers_count: number
          following_count: number
          handle: string
          links: Json
          profile_id: string
          profile_public: boolean
          rank: string
          ranking_opt_out: boolean
          updated_at: string
          xp: number
        }
        Insert: {
          bio?: string | null
          created_at?: string
          followers_count?: number
          following_count?: number
          handle: string
          links?: Json
          profile_id: string
          profile_public?: boolean
          rank?: string
          ranking_opt_out?: boolean
          updated_at?: string
          xp?: number
        }
        Update: {
          bio?: string | null
          created_at?: string
          followers_count?: number
          following_count?: number
          handle?: string
          links?: Json
          profile_id?: string
          profile_public?: boolean
          rank?: string
          ranking_opt_out?: boolean
          updated_at?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "creator_profiles_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_checkin_additions: {
        Row: {
          added_on: string
          content_id: string | null
          created_at: string
          id: string
          kind: string
          macros_json: Json | null
          notes: string | null
          patient_id: string
          source: string
          title: string
          updated_at: string
        }
        Insert: {
          added_on: string
          content_id?: string | null
          created_at?: string
          id?: string
          kind: string
          macros_json?: Json | null
          notes?: string | null
          patient_id: string
          source: string
          title: string
          updated_at?: string
        }
        Update: {
          added_on?: string
          content_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          macros_json?: Json | null
          notes?: string | null
          patient_id?: string
          source?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_checkin_additions_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_checkin_additions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_checkins: {
        Row: {
          created_at: string
          data_origin: string | null
          date: string
          followed_plan: boolean | null
          hr_rest_bpm: number | null
          id: string
          mood: number | null
          patient_id: string
          recovery_score: number | null
          sleep_hours: number | null
          sleep_score: number | null
          source: string
          steps: number | null
          trained: boolean | null
          water_ml: number | null
          weight_kg: number | null
        }
        Insert: {
          created_at?: string
          data_origin?: string | null
          date: string
          followed_plan?: boolean | null
          hr_rest_bpm?: number | null
          id?: string
          mood?: number | null
          patient_id: string
          recovery_score?: number | null
          sleep_hours?: number | null
          sleep_score?: number | null
          source?: string
          steps?: number | null
          trained?: boolean | null
          water_ml?: number | null
          weight_kg?: number | null
        }
        Update: {
          created_at?: string
          data_origin?: string | null
          date?: string
          followed_plan?: boolean | null
          hr_rest_bpm?: number | null
          id?: string
          mood?: number | null
          patient_id?: string
          recovery_score?: number | null
          sleep_hours?: number | null
          sleep_score?: number | null
          source?: string
          steps?: number | null
          trained?: boolean | null
          water_ml?: number | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "daily_checkins_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_quests: {
        Row: {
          ai_completion_check: Json | null
          ai_description: string | null
          ai_title: string | null
          completed_at: string | null
          created_at: string
          date: string
          id: string
          patient_id: string
          reward_tokens: number
          skipped_at: string | null
          status: string
          template_id: string | null
        }
        Insert: {
          ai_completion_check?: Json | null
          ai_description?: string | null
          ai_title?: string | null
          completed_at?: string | null
          created_at?: string
          date: string
          id?: string
          patient_id: string
          reward_tokens: number
          skipped_at?: string | null
          status?: string
          template_id?: string | null
        }
        Update: {
          ai_completion_check?: Json | null
          ai_description?: string | null
          ai_title?: string | null
          completed_at?: string | null
          created_at?: string
          date?: string
          id?: string
          patient_id?: string
          reward_tokens?: number
          skipped_at?: string | null
          status?: string
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "daily_quests_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_quests_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "quest_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_achievements: {
        Row: {
          achievement_kind: string
          doctor_id: string
          id: string
          reward_points: number
          unlocked_at: string
        }
        Insert: {
          achievement_kind: string
          doctor_id: string
          id?: string
          reward_points?: number
          unlocked_at?: string
        }
        Update: {
          achievement_kind?: string
          doctor_id?: string
          id?: string
          reward_points?: number
          unlocked_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_achievements_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_achievements_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_achievements_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_agents: {
        Row: {
          config: Json
          created_at: string
          doctor_id: string
          enabled: boolean
          id: string
          last_run_at: string | null
          next_run_at: string | null
          template_kind: string
          updated_at: string
        }
        Insert: {
          config?: Json
          created_at?: string
          doctor_id: string
          enabled?: boolean
          id?: string
          last_run_at?: string | null
          next_run_at?: string | null
          template_kind: string
          updated_at?: string
        }
        Update: {
          config?: Json
          created_at?: string
          doctor_id?: string
          enabled?: boolean
          id?: string
          last_run_at?: string | null
          next_run_at?: string | null
          template_kind?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_agents_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_agents_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_agents_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_agents_template_kind_fkey"
            columns: ["template_kind"]
            isOneToOne: false
            referencedRelation: "agent_templates"
            referencedColumns: ["kind"]
          },
        ]
      }
      doctor_blog_posts: {
        Row: {
          body_md: string
          cover_url: string | null
          created_at: string
          doctor_id: string
          excerpt: string | null
          id: string
          published_at: string | null
          slug: string
          status: string
          tags: string[]
          title: string
          updated_at: string
          view_count: number
        }
        Insert: {
          body_md: string
          cover_url?: string | null
          created_at?: string
          doctor_id: string
          excerpt?: string | null
          id?: string
          published_at?: string | null
          slug: string
          status?: string
          tags?: string[]
          title: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          body_md?: string
          cover_url?: string | null
          created_at?: string
          doctor_id?: string
          excerpt?: string | null
          id?: string
          published_at?: string | null
          slug?: string
          status?: string
          tags?: string[]
          title?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "doctor_blog_posts_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_blog_posts_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_blog_posts_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_faqs: {
        Row: {
          answer: string
          created_at: string
          display_order: number
          doctor_id: string
          id: string
          is_active: boolean
          question: string
          updated_at: string
        }
        Insert: {
          answer: string
          created_at?: string
          display_order?: number
          doctor_id: string
          id?: string
          is_active?: boolean
          question: string
          updated_at?: string
        }
        Update: {
          answer?: string
          created_at?: string
          display_order?: number
          doctor_id?: string
          id?: string
          is_active?: boolean
          question?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_faqs_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_faqs_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_faqs_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_leads: {
        Row: {
          admin_notes: string | null
          contacted_at: string | null
          converted_at: string | null
          converted_to_doctor_id: string | null
          council_number: string | null
          created_at: string
          current_clients_per_month: number | null
          email: string
          id: string
          instagram: string | null
          name: string
          qualified_at: string | null
          referrer_url: string | null
          source: string | null
          specialty: string
          status: string
          updated_at: string
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
          whatsapp: string | null
          why_apexy: string | null
        }
        Insert: {
          admin_notes?: string | null
          contacted_at?: string | null
          converted_at?: string | null
          converted_to_doctor_id?: string | null
          council_number?: string | null
          created_at?: string
          current_clients_per_month?: number | null
          email: string
          id?: string
          instagram?: string | null
          name: string
          qualified_at?: string | null
          referrer_url?: string | null
          source?: string | null
          specialty: string
          status?: string
          updated_at?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          whatsapp?: string | null
          why_apexy?: string | null
        }
        Update: {
          admin_notes?: string | null
          contacted_at?: string | null
          converted_at?: string | null
          converted_to_doctor_id?: string | null
          council_number?: string | null
          created_at?: string
          current_clients_per_month?: number | null
          email?: string
          id?: string
          instagram?: string | null
          name?: string
          qualified_at?: string | null
          referrer_url?: string | null
          source?: string | null
          specialty?: string
          status?: string
          updated_at?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          whatsapp?: string | null
          why_apexy?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "doctor_leads_converted_to_doctor_id_fkey"
            columns: ["converted_to_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_leads_converted_to_doctor_id_fkey"
            columns: ["converted_to_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_leads_converted_to_doctor_id_fkey"
            columns: ["converted_to_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_missions: {
        Row: {
          campaign_id: string | null
          completed_at: string | null
          created_at: string
          current_count: number
          custom_description: string | null
          custom_title: string | null
          doctor_id: string
          expires_at: string | null
          id: string
          is_custom: boolean
          mission_kind: string
          reward_points: number
          status: string
          target_count: number
          updated_at: string
          week_start: string
        }
        Insert: {
          campaign_id?: string | null
          completed_at?: string | null
          created_at?: string
          current_count?: number
          custom_description?: string | null
          custom_title?: string | null
          doctor_id: string
          expires_at?: string | null
          id?: string
          is_custom?: boolean
          mission_kind: string
          reward_points: number
          status?: string
          target_count: number
          updated_at?: string
          week_start: string
        }
        Update: {
          campaign_id?: string | null
          completed_at?: string | null
          created_at?: string
          current_count?: number
          custom_description?: string | null
          custom_title?: string | null
          doctor_id?: string
          expires_at?: string | null
          id?: string
          is_custom?: boolean
          mission_kind?: string
          reward_points?: number
          status?: string
          target_count?: number
          updated_at?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_missions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "doctor_rewards_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_missions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_missions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_missions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_plans: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          doctor_id: string
          duration_min: number | null
          id: string
          is_active: boolean
          is_featured: boolean
          price_brl_cents: number
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          doctor_id: string
          duration_min?: number | null
          id?: string
          is_active?: boolean
          is_featured?: boolean
          price_brl_cents: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          doctor_id?: string
          duration_min?: number | null
          id?: string
          is_active?: boolean
          is_featured?: boolean
          price_brl_cents?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_plans_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_plans_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_plans_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_portfolio: {
        Row: {
          after_url: string
          before_url: string | null
          consent_acknowledged_at: string | null
          consent_obtained: boolean
          created_at: string
          description: string | null
          display_order: number
          doctor_id: string
          duration_label: string | null
          id: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          after_url: string
          before_url?: string | null
          consent_acknowledged_at?: string | null
          consent_obtained?: boolean
          created_at?: string
          description?: string | null
          display_order?: number
          doctor_id: string
          duration_label?: string | null
          id?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          after_url?: string
          before_url?: string | null
          consent_acknowledged_at?: string | null
          consent_obtained?: boolean
          created_at?: string
          description?: string | null
          display_order?: number
          doctor_id?: string
          duration_label?: string | null
          id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_portfolio_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_portfolio_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_portfolio_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_profile_views: {
        Row: {
          doctor_id: string
          id: string
          viewed_at: string
          viewer_user_id: string | null
        }
        Insert: {
          doctor_id: string
          id?: string
          viewed_at?: string
          viewer_user_id?: string | null
        }
        Update: {
          doctor_id?: string
          id?: string
          viewed_at?: string
          viewer_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "doctor_profile_views_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_profile_views_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_profile_views_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_referrals: {
        Row: {
          converted_at: string | null
          created_at: string
          id: string
          ip_hash: string | null
          referral_code: string
          referred_profile_id: string | null
          referrer_doctor_id: string
          registered_at: string | null
          reward_credit_brl: number
          reward_paid: boolean
          reward_points: number
          status: string
          updated_at: string
          user_agent: string | null
        }
        Insert: {
          converted_at?: string | null
          created_at?: string
          id?: string
          ip_hash?: string | null
          referral_code: string
          referred_profile_id?: string | null
          referrer_doctor_id: string
          registered_at?: string | null
          reward_credit_brl?: number
          reward_paid?: boolean
          reward_points?: number
          status?: string
          updated_at?: string
          user_agent?: string | null
        }
        Update: {
          converted_at?: string | null
          created_at?: string
          id?: string
          ip_hash?: string | null
          referral_code?: string
          referred_profile_id?: string | null
          referrer_doctor_id?: string
          registered_at?: string | null
          reward_credit_brl?: number
          reward_paid?: boolean
          reward_points?: number
          status?: string
          updated_at?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "doctor_referrals_referred_profile_id_fkey"
            columns: ["referred_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_referrals_referrer_doctor_id_fkey"
            columns: ["referrer_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_referrals_referrer_doctor_id_fkey"
            columns: ["referrer_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_referrals_referrer_doctor_id_fkey"
            columns: ["referrer_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_review_reports: {
        Row: {
          created_at: string
          id: string
          reason: string
          reporter_user_id: string
          resolved_at: string | null
          resolved_by: string | null
          review_id: string
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          reason: string
          reporter_user_id: string
          resolved_at?: string | null
          resolved_by?: string | null
          review_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          reporter_user_id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          review_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_review_reports_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "doctor_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_reviews: {
        Row: {
          appointment_id: string
          comment: string | null
          created_at: string
          display_name: string
          doctor_id: string
          id: string
          patient_id: string
          photo_url: string | null
          reply_created_at: string | null
          reply_text: string | null
          reply_updated_at: string | null
          stars: number
          status: string
          updated_at: string
        }
        Insert: {
          appointment_id: string
          comment?: string | null
          created_at?: string
          display_name: string
          doctor_id: string
          id?: string
          patient_id: string
          photo_url?: string | null
          reply_created_at?: string | null
          reply_text?: string | null
          reply_updated_at?: string | null
          stars: number
          status?: string
          updated_at?: string
        }
        Update: {
          appointment_id?: string
          comment?: string | null
          created_at?: string
          display_name?: string
          doctor_id?: string
          id?: string
          patient_id?: string
          photo_url?: string | null
          reply_created_at?: string | null
          reply_text?: string | null
          reply_updated_at?: string | null
          stars?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_reviews_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: true
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_reviews_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_reviews_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_reviews_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_reviews_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_rewards: {
        Row: {
          auto_freeze_enabled: boolean
          created_at: string
          current_level: string
          doctor_id: string
          last_login_date: string | null
          lifetime_points: number
          login_streak_days: number
          longest_streak_days: number
          referral_code: string
          total_points: number
          updated_at: string
        }
        Insert: {
          auto_freeze_enabled?: boolean
          created_at?: string
          current_level?: string
          doctor_id: string
          last_login_date?: string | null
          lifetime_points?: number
          login_streak_days?: number
          longest_streak_days?: number
          referral_code: string
          total_points?: number
          updated_at?: string
        }
        Update: {
          auto_freeze_enabled?: boolean
          created_at?: string
          current_level?: string
          doctor_id?: string
          last_login_date?: string | null
          lifetime_points?: number
          login_streak_days?: number
          longest_streak_days?: number
          referral_code?: string
          total_points?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_rewards_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: true
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_rewards_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: true
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_rewards_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: true
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_rewards_campaigns: {
        Row: {
          active: boolean
          banner_rgb: string
          banner_text: string | null
          created_at: string
          created_by: string | null
          description: string | null
          discount_pct: number | null
          discount_reward: string | null
          ends_at: string
          id: string
          multiplier_action: string | null
          multiplier_value: number | null
          name: string
          starts_at: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          banner_rgb?: string
          banner_text?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          discount_pct?: number | null
          discount_reward?: string | null
          ends_at: string
          id?: string
          multiplier_action?: string | null
          multiplier_value?: number | null
          name: string
          starts_at: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          banner_rgb?: string
          banner_text?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          discount_pct?: number | null
          discount_reward?: string | null
          ends_at?: string
          id?: string
          multiplier_action?: string | null
          multiplier_value?: number | null
          name?: string
          starts_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_rewards_campaigns_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_rewards_earnings: {
        Row: {
          action: string
          base_points: number
          created_at: string
          doctor_id: string
          effective_points: number
          id: string
          metadata: Json | null
          multiplier: number
          reference_id: string | null
        }
        Insert: {
          action: string
          base_points: number
          created_at?: string
          doctor_id: string
          effective_points: number
          id?: string
          metadata?: Json | null
          multiplier?: number
          reference_id?: string | null
        }
        Update: {
          action?: string
          base_points?: number
          created_at?: string
          doctor_id?: string
          effective_points?: number
          id?: string
          metadata?: Json | null
          multiplier?: number
          reference_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "doctor_rewards_earnings_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_rewards_earnings_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_rewards_earnings_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_rewards_redemptions: {
        Row: {
          cost_points: number
          created_at: string
          doctor_id: string
          expires_at: string | null
          id: string
          metadata: Json | null
          reward: string
          status: string
          updated_at: string
        }
        Insert: {
          cost_points: number
          created_at?: string
          doctor_id: string
          expires_at?: string | null
          id?: string
          metadata?: Json | null
          reward: string
          status?: string
          updated_at?: string
        }
        Update: {
          cost_points?: number
          created_at?: string
          doctor_id?: string
          expires_at?: string | null
          id?: string
          metadata?: Json | null
          reward?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_rewards_redemptions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_rewards_redemptions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_rewards_redemptions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_settings: {
        Row: {
          accent_color: string | null
          approach: string | null
          bio: string | null
          brand_logo_url: string | null
          cover_image_url: string | null
          cover_position_y: number
          created_at: string
          doctor_id: string
          formation: string | null
          ga4_measurement_id: string | null
          ical_feed_token: string | null
          instagram_handle: string | null
          meta_pixel_id: string | null
          notify_cancellation: boolean
          notify_channel_app: boolean
          notify_channel_email: boolean
          notify_channel_whatsapp: boolean
          notify_new_appointment: boolean
          notify_payment_confirmed: boolean
          photo_url: string | null
          price_primeira_consulta: number | null
          price_reagendamento: number | null
          price_retorno: number | null
          quiet_hours_end: string | null
          quiet_hours_start: string | null
          tagline: string | null
          tiktok_pixel_id: string | null
          updated_at: string
          years_experience: number | null
        }
        Insert: {
          accent_color?: string | null
          approach?: string | null
          bio?: string | null
          brand_logo_url?: string | null
          cover_image_url?: string | null
          cover_position_y?: number
          created_at?: string
          doctor_id: string
          formation?: string | null
          ga4_measurement_id?: string | null
          ical_feed_token?: string | null
          instagram_handle?: string | null
          meta_pixel_id?: string | null
          notify_cancellation?: boolean
          notify_channel_app?: boolean
          notify_channel_email?: boolean
          notify_channel_whatsapp?: boolean
          notify_new_appointment?: boolean
          notify_payment_confirmed?: boolean
          photo_url?: string | null
          price_primeira_consulta?: number | null
          price_reagendamento?: number | null
          price_retorno?: number | null
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          tagline?: string | null
          tiktok_pixel_id?: string | null
          updated_at?: string
          years_experience?: number | null
        }
        Update: {
          accent_color?: string | null
          approach?: string | null
          bio?: string | null
          brand_logo_url?: string | null
          cover_image_url?: string | null
          cover_position_y?: number
          created_at?: string
          doctor_id?: string
          formation?: string | null
          ga4_measurement_id?: string | null
          ical_feed_token?: string | null
          instagram_handle?: string | null
          meta_pixel_id?: string | null
          notify_cancellation?: boolean
          notify_channel_app?: boolean
          notify_channel_email?: boolean
          notify_channel_whatsapp?: boolean
          notify_new_appointment?: boolean
          notify_payment_confirmed?: boolean
          photo_url?: string | null
          price_primeira_consulta?: number | null
          price_reagendamento?: number | null
          price_retorno?: number | null
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          tagline?: string | null
          tiktok_pixel_id?: string | null
          updated_at?: string
          years_experience?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "doctor_settings_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: true
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_settings_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: true
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_settings_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: true
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_subscription_events: {
        Row: {
          actor_profile_id: string | null
          created_at: string
          doctor_id: string
          from_tier: string | null
          id: string
          notes: string | null
          reason: string
          to_tier: string
        }
        Insert: {
          actor_profile_id?: string | null
          created_at?: string
          doctor_id: string
          from_tier?: string | null
          id?: string
          notes?: string | null
          reason: string
          to_tier: string
        }
        Update: {
          actor_profile_id?: string | null
          created_at?: string
          doctor_id?: string
          from_tier?: string | null
          id?: string
          notes?: string | null
          reason?: string
          to_tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_subscription_events_actor_profile_id_fkey"
            columns: ["actor_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_subscription_events_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_subscription_events_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_subscription_events_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_subscriptions: {
        Row: {
          abacatepay_subscription_id: string | null
          canceled_at: string | null
          created_at: string
          current_period_end: string | null
          doctor_id: string
          id: string
          plan: string
          status: string
          updated_at: string
        }
        Insert: {
          abacatepay_subscription_id?: string | null
          canceled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          doctor_id: string
          id?: string
          plan: string
          status?: string
          updated_at?: string
        }
        Update: {
          abacatepay_subscription_id?: string | null
          canceled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          doctor_id?: string
          id?: string
          plan?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_subscriptions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_subscriptions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_subscriptions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_tags: {
        Row: {
          created_at: string
          doctor_id: string
          tag_id: string
        }
        Insert: {
          created_at?: string
          doctor_id: string
          tag_id: string
        }
        Update: {
          created_at?: string
          doctor_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_tags_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_tags_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_tags_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "specialty_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_trust_tier_history: {
        Row: {
          changed_at: string
          changed_by_profile_id: string | null
          doctor_id: string
          from_tier: string
          id: string
          reason: string
          snapshot: Json
          to_tier: string
        }
        Insert: {
          changed_at?: string
          changed_by_profile_id?: string | null
          doctor_id: string
          from_tier: string
          id?: string
          reason: string
          snapshot: Json
          to_tier: string
        }
        Update: {
          changed_at?: string
          changed_by_profile_id?: string | null
          doctor_id?: string
          from_tier?: string
          id?: string
          reason?: string
          snapshot?: Json
          to_tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_trust_tier_history_changed_by_profile_id_fkey"
            columns: ["changed_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_trust_tier_history_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "doctor_trust_tier_history_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_trust_tier_history_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      doctors: {
        Row: {
          accepting_master_patients: boolean
          accepting_pro_patients: boolean
          created_at: string
          crn: string | null
          id: string
          is_listed_in_marketplace: boolean
          max_master_patients: number
          max_pro_patients: number
          monthly_price_cents: number | null
          payout_auto_enabled: boolean
          payout_minimum_cents: number
          payout_pix_key: string | null
          payout_pix_key_type: string | null
          payout_terms_accepted_at: string | null
          pricing_published_at: string | null
          profile_id: string
          public_city: string | null
          public_consultation_mode: string
          public_slug: string | null
          specialty: string | null
          subscription_expires_at: string | null
          subscription_started_at: string | null
          subscription_tier: string
          trust_evaluation_fail_streak: number
          trust_score_snapshot: Json | null
          trust_tier: string
          trust_tier_calculated_at: string | null
          trust_tier_celebration_shown_at: string | null
          voice_examples: string[] | null
        }
        Insert: {
          accepting_master_patients?: boolean
          accepting_pro_patients?: boolean
          created_at?: string
          crn?: string | null
          id?: string
          is_listed_in_marketplace?: boolean
          max_master_patients?: number
          max_pro_patients?: number
          monthly_price_cents?: number | null
          payout_auto_enabled?: boolean
          payout_minimum_cents?: number
          payout_pix_key?: string | null
          payout_pix_key_type?: string | null
          payout_terms_accepted_at?: string | null
          pricing_published_at?: string | null
          profile_id: string
          public_city?: string | null
          public_consultation_mode?: string
          public_slug?: string | null
          specialty?: string | null
          subscription_expires_at?: string | null
          subscription_started_at?: string | null
          subscription_tier?: string
          trust_evaluation_fail_streak?: number
          trust_score_snapshot?: Json | null
          trust_tier?: string
          trust_tier_calculated_at?: string | null
          trust_tier_celebration_shown_at?: string | null
          voice_examples?: string[] | null
        }
        Update: {
          accepting_master_patients?: boolean
          accepting_pro_patients?: boolean
          created_at?: string
          crn?: string | null
          id?: string
          is_listed_in_marketplace?: boolean
          max_master_patients?: number
          max_pro_patients?: number
          monthly_price_cents?: number | null
          payout_auto_enabled?: boolean
          payout_minimum_cents?: number
          payout_pix_key?: string | null
          payout_pix_key_type?: string | null
          payout_terms_accepted_at?: string | null
          pricing_published_at?: string | null
          profile_id?: string
          public_city?: string | null
          public_consultation_mode?: string
          public_slug?: string | null
          specialty?: string | null
          subscription_expires_at?: string | null
          subscription_started_at?: string | null
          subscription_tier?: string
          trust_evaluation_fail_streak?: number
          trust_score_snapshot?: Json | null
          trust_tier?: string
          trust_tier_calculated_at?: string | null
          trust_tier_celebration_shown_at?: string | null
          voice_examples?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "doctors_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_events: {
        Row: {
          created_at: string
          email_category: string
          email_template: string
          event_type: string
          id: string
          metadata: Json
          resend_id: string
          subject: string | null
          to_email: string
          to_user_id: string | null
        }
        Insert: {
          created_at?: string
          email_category: string
          email_template: string
          event_type: string
          id?: string
          metadata?: Json
          resend_id: string
          subject?: string | null
          to_email: string
          to_user_id?: string | null
        }
        Update: {
          created_at?: string
          email_category?: string
          email_template?: string
          event_type?: string
          id?: string
          metadata?: Json
          resend_id?: string
          subject?: string | null
          to_email?: string
          to_user_id?: string | null
        }
        Relationships: []
      }
      email_preferences: {
        Row: {
          marketing_opted_in: boolean
          marketing_opted_out_at: string | null
          unsubscribe_token: string
          updated_at: string
          user_id: string
        }
        Insert: {
          marketing_opted_in?: boolean
          marketing_opted_out_at?: string | null
          unsubscribe_token?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          marketing_opted_in?: boolean
          marketing_opted_out_at?: string | null
          unsubscribe_token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      energy_calculations: {
        Row: {
          activity_factor: number
          adjustment_kcal: number | null
          age: number | null
          bmr_kcal: number | null
          calculated_at: string
          carbs_pct: number | null
          created_at: string
          doctor_id: string | null
          fat_pct: number | null
          formula: string
          goal: string | null
          height_cm: number | null
          id: string
          notes: string | null
          patient_id: string
          protein_g_per_kg: number | null
          sex: string | null
          target_kcal: number | null
          tee_kcal: number | null
          weight_kg: number | null
        }
        Insert: {
          activity_factor?: number
          adjustment_kcal?: number | null
          age?: number | null
          bmr_kcal?: number | null
          calculated_at?: string
          carbs_pct?: number | null
          created_at?: string
          doctor_id?: string | null
          fat_pct?: number | null
          formula?: string
          goal?: string | null
          height_cm?: number | null
          id?: string
          notes?: string | null
          patient_id: string
          protein_g_per_kg?: number | null
          sex?: string | null
          target_kcal?: number | null
          tee_kcal?: number | null
          weight_kg?: number | null
        }
        Update: {
          activity_factor?: number
          adjustment_kcal?: number | null
          age?: number | null
          bmr_kcal?: number | null
          calculated_at?: string
          carbs_pct?: number | null
          created_at?: string
          doctor_id?: string | null
          fat_pct?: number | null
          formula?: string
          goal?: string | null
          height_cm?: number | null
          id?: string
          notes?: string | null
          patient_id?: string
          protein_g_per_kg?: number | null
          sex?: string | null
          target_kcal?: number | null
          tee_kcal?: number | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "energy_calculations_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "energy_calculations_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "energy_calculations_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "energy_calculations_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_library: {
        Row: {
          animation_status: string | null
          animation_clip: string | null
          brand: string | null
          breathing_pattern: string | null
          camera_preset: string | null
          common_mistakes: string[] | null
          contraindications: string[] | null
          created_at: string
          default_reps: string | null
          default_rest_seconds: number | null
          default_sets: number | null
          demo_video_url: string | null
          difficulty: string | null
          doctor_id: string | null
          equipment: string | null
          execution_steps: string[] | null
          force_type: string | null
          id: string
          image_end_url: string | null
          image_start_url: string | null
          is_public: boolean
          mechanic: string | null
          media_review_notes: string | null
          media_review_status: string | null
          media_source: string | null
          mixamo_animation_id: string | null
          model_url: string | null
          movement_pattern: string | null
          muscle_group: string
          name: string
          notes: string | null
          plane_of_motion: string | null
          playback_speed: number | null
          preview_url: string | null
          primary_muscles: string[] | null
          progression_to: string | null
          prop_files: string[] | null
          regression_of: string | null
          render_status: string | null
          required_tier: string
          rpe_range: string | null
          search_aliases: string[] | null
          secondary_muscles: string[] | null
          slug: string | null
          tags: string[] | null
          tempo_default: string | null
          thumbnail_url: string | null
          unilateral: boolean | null
          updated_at: string
        }
        Insert: {
          animation_status?: string | null
          animation_clip?: string | null
          brand?: string | null
          breathing_pattern?: string | null
          camera_preset?: string | null
          common_mistakes?: string[] | null
          contraindications?: string[] | null
          created_at?: string
          default_reps?: string | null
          default_rest_seconds?: number | null
          default_sets?: number | null
          demo_video_url?: string | null
          difficulty?: string | null
          doctor_id?: string | null
          equipment?: string | null
          execution_steps?: string[] | null
          force_type?: string | null
          id?: string
          image_end_url?: string | null
          image_start_url?: string | null
          is_public?: boolean
          mechanic?: string | null
          media_review_notes?: string | null
          media_review_status?: string | null
          media_source?: string | null
          mixamo_animation_id?: string | null
          model_url?: string | null
          movement_pattern?: string | null
          muscle_group: string
          name: string
          notes?: string | null
          plane_of_motion?: string | null
          playback_speed?: number | null
          preview_url?: string | null
          primary_muscles?: string[] | null
          progression_to?: string | null
          prop_files?: string[] | null
          regression_of?: string | null
          render_status?: string | null
          required_tier?: string
          rpe_range?: string | null
          search_aliases?: string[] | null
          secondary_muscles?: string[] | null
          slug?: string | null
          tags?: string[] | null
          tempo_default?: string | null
          thumbnail_url?: string | null
          unilateral?: boolean | null
          updated_at?: string
        }
        Update: {
          animation_status?: string | null
          animation_clip?: string | null
          brand?: string | null
          breathing_pattern?: string | null
          camera_preset?: string | null
          common_mistakes?: string[] | null
          contraindications?: string[] | null
          created_at?: string
          default_reps?: string | null
          default_rest_seconds?: number | null
          default_sets?: number | null
          demo_video_url?: string | null
          difficulty?: string | null
          doctor_id?: string | null
          equipment?: string | null
          execution_steps?: string[] | null
          force_type?: string | null
          id?: string
          image_end_url?: string | null
          image_start_url?: string | null
          is_public?: boolean
          mechanic?: string | null
          media_review_notes?: string | null
          media_review_status?: string | null
          media_source?: string | null
          mixamo_animation_id?: string | null
          model_url?: string | null
          movement_pattern?: string | null
          muscle_group?: string
          name?: string
          notes?: string | null
          plane_of_motion?: string | null
          playback_speed?: number | null
          preview_url?: string | null
          primary_muscles?: string[] | null
          progression_to?: string | null
          prop_files?: string[] | null
          regression_of?: string | null
          render_status?: string | null
          required_tier?: string
          rpe_range?: string | null
          search_aliases?: string[] | null
          secondary_muscles?: string[] | null
          slug?: string | null
          tags?: string[] | null
          tempo_default?: string | null
          thumbnail_url?: string | null
          unilateral?: boolean | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercise_library_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "exercise_library_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_library_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_library_progression_to_fkey"
            columns: ["progression_to"]
            isOneToOne: false
            referencedRelation: "exercise_library"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_library_regression_of_fkey"
            columns: ["regression_of"]
            isOneToOne: false
            referencedRelation: "exercise_library"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_render_jobs: {
        Row: {
          animation_file: string | null
          animation_source: string | null
          character_variant: string | null
          created_at: string | null
          error_message: string | null
          exercise_id: string
          id: string
          output_glb_url: string | null
          output_png_url: string | null
          output_webm_url: string | null
          prop_files: string[] | null
          render_time_ms: number | null
          retries: number | null
          status: string
          updated_at: string | null
        }
        Insert: {
          animation_file?: string | null
          animation_source?: string | null
          character_variant?: string | null
          created_at?: string | null
          error_message?: string | null
          exercise_id: string
          id?: string
          output_glb_url?: string | null
          output_png_url?: string | null
          output_webm_url?: string | null
          prop_files?: string[] | null
          render_time_ms?: number | null
          retries?: number | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          animation_file?: string | null
          animation_source?: string | null
          character_variant?: string | null
          created_at?: string | null
          error_message?: string | null
          exercise_id?: string
          id?: string
          output_glb_url?: string | null
          output_png_url?: string | null
          output_webm_url?: string | null
          prop_files?: string[] | null
          render_time_ms?: number | null
          retries?: number | null
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exercise_render_jobs_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercise_library"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_flags: {
        Row: {
          enabled_globally: boolean
          key: string
          overrides_profile_ids: string[]
          rollout_pct: number
          updated_at: string
        }
        Insert: {
          enabled_globally?: boolean
          key: string
          overrides_profile_ids?: string[]
          rollout_pct?: number
          updated_at?: string
        }
        Update: {
          enabled_globally?: boolean
          key?: string
          overrides_profile_ids?: string[]
          rollout_pct?: number
          updated_at?: string
        }
        Relationships: []
      }
      feature_waitlist: {
        Row: {
          created_at: string
          feature_key: string
          id: string
          profile_id: string
        }
        Insert: {
          created_at?: string
          feature_key: string
          id?: string
          profile_id: string
        }
        Update: {
          created_at?: string
          feature_key?: string
          id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feature_waitlist_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feedbacks: {
        Row: {
          category: string
          context: Json | null
          created_at: string
          id: string
          improvement: string | null
          message: string
          profile_id: string | null
          rating: number
          reviewed_at: string | null
          status: string
          user_id: string
        }
        Insert: {
          category?: string
          context?: Json | null
          created_at?: string
          id?: string
          improvement?: string | null
          message: string
          profile_id?: string | null
          rating: number
          reviewed_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          category?: string
          context?: Json | null
          created_at?: string
          id?: string
          improvement?: string | null
          message?: string
          profile_id?: string | null
          rating?: number
          reviewed_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedbacks_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      food_audit_suggestions: {
        Row: {
          applied: boolean | null
          applied_at: string | null
          applied_by: string | null
          confidence: number
          created_at: string | null
          food_id: string
          id: string
          macros_assessment: string
          name_ok: boolean
          reasoning: string | null
          rejected: boolean | null
          rejected_at: string | null
          rejected_by: string | null
          rejected_reason: string | null
          reviewed_at: string | null
          reviewer_model: string
          sources: Json | null
          suggested_macros: Json | null
          suggested_name: string | null
          verification_links: Json | null
        }
        Insert: {
          applied?: boolean | null
          applied_at?: string | null
          applied_by?: string | null
          confidence: number
          created_at?: string | null
          food_id: string
          id?: string
          macros_assessment: string
          name_ok: boolean
          reasoning?: string | null
          rejected?: boolean | null
          rejected_at?: string | null
          rejected_by?: string | null
          rejected_reason?: string | null
          reviewed_at?: string | null
          reviewer_model: string
          sources?: Json | null
          suggested_macros?: Json | null
          suggested_name?: string | null
          verification_links?: Json | null
        }
        Update: {
          applied?: boolean | null
          applied_at?: string | null
          applied_by?: string | null
          confidence?: number
          created_at?: string | null
          food_id?: string
          id?: string
          macros_assessment?: string
          name_ok?: boolean
          reasoning?: string | null
          rejected?: boolean | null
          rejected_at?: string | null
          rejected_by?: string | null
          rejected_reason?: string | null
          reviewed_at?: string | null
          reviewer_model?: string
          sources?: Json | null
          suggested_macros?: Json | null
          suggested_name?: string | null
          verification_links?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "food_audit_suggestions_applied_by_fkey"
            columns: ["applied_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_audit_suggestions_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "food_library"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_audit_suggestions_rejected_by_fkey"
            columns: ["rejected_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      food_library: {
        Row: {
          audit_notes: Json | null
          barcode: string | null
          brand: string | null
          calories: number
          carbs_g: number
          category: string | null
          created_at: string
          doctor_id: string | null
          fat_g: number
          fiber_g: number | null
          id: string
          image_url: string | null
          image_urls: Json | null
          is_public: boolean
          name: string
          needs_review: boolean
          nutriments_extra: Json | null
          protein_g: number
          recipe_ingredients: Json | null
          ref_qty: number
          ref_weight_g: number
          required_tier: string
          sodium_mg: number | null
          unit: string
          updated_at: string
        }
        Insert: {
          audit_notes?: Json | null
          barcode?: string | null
          brand?: string | null
          calories?: number
          carbs_g?: number
          category?: string | null
          created_at?: string
          doctor_id?: string | null
          fat_g?: number
          fiber_g?: number | null
          id?: string
          image_url?: string | null
          image_urls?: Json | null
          is_public?: boolean
          name: string
          needs_review?: boolean
          nutriments_extra?: Json | null
          protein_g?: number
          recipe_ingredients?: Json | null
          ref_qty?: number
          ref_weight_g?: number
          required_tier?: string
          sodium_mg?: number | null
          unit?: string
          updated_at?: string
        }
        Update: {
          audit_notes?: Json | null
          barcode?: string | null
          brand?: string | null
          calories?: number
          carbs_g?: number
          category?: string | null
          created_at?: string
          doctor_id?: string | null
          fat_g?: number
          fiber_g?: number | null
          id?: string
          image_url?: string | null
          image_urls?: Json | null
          is_public?: boolean
          name?: string
          needs_review?: boolean
          nutriments_extra?: Json | null
          protein_g?: number
          recipe_ingredients?: Json | null
          ref_qty?: number
          ref_weight_g?: number
          required_tier?: string
          sodium_mg?: number | null
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_library_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "food_library_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_library_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      food_log_daily_usage: {
        Row: {
          count: number
          date: string
          patient_id: string
        }
        Insert: {
          count?: number
          date?: string
          patient_id: string
        }
        Update: {
          count?: number
          date?: string
          patient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_log_daily_usage_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      food_log_items: {
        Row: {
          carb_g: number
          content_item_id: string | null
          created_at: string
          fat_g: number
          food_log_id: string
          id: string
          kcal: number
          name: string
          origin: string
          position: number
          protein_g: number
          quantity_g: number
        }
        Insert: {
          carb_g?: number
          content_item_id?: string | null
          created_at?: string
          fat_g?: number
          food_log_id: string
          id?: string
          kcal?: number
          name: string
          origin: string
          position?: number
          protein_g?: number
          quantity_g: number
        }
        Update: {
          carb_g?: number
          content_item_id?: string | null
          created_at?: string
          fat_g?: number
          food_log_id?: string
          id?: string
          kcal?: number
          name?: string
          origin?: string
          position?: number
          protein_g?: number
          quantity_g?: number
        }
        Relationships: [
          {
            foreignKeyName: "food_log_items_content_item_id_fkey"
            columns: ["content_item_id"]
            isOneToOne: false
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_log_items_food_log_id_fkey"
            columns: ["food_log_id"]
            isOneToOne: false
            referencedRelation: "food_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      food_logs: {
        Row: {
          ai_raw_response: Json | null
          confidence: string
          created_at: string
          date: string
          id: string
          logged_at: string
          meal_slot: string
          notes: string | null
          patient_id: string
          photo_path: string | null
          source: string
          total_carb_g: number
          total_fat_g: number
          total_kcal: number
          total_protein_g: number
          updated_at: string
        }
        Insert: {
          ai_raw_response?: Json | null
          confidence?: string
          created_at?: string
          date?: string
          id?: string
          logged_at?: string
          meal_slot?: string
          notes?: string | null
          patient_id: string
          photo_path?: string | null
          source?: string
          total_carb_g?: number
          total_fat_g?: number
          total_kcal?: number
          total_protein_g?: number
          updated_at?: string
        }
        Update: {
          ai_raw_response?: Json | null
          confidence?: string
          created_at?: string
          date?: string
          id?: string
          logged_at?: string
          meal_slot?: string
          notes?: string | null
          patient_id?: string
          photo_path?: string | null
          source?: string
          total_carb_g?: number
          total_fat_g?: number
          total_kcal?: number
          total_protein_g?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_logs_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      guidelines: {
        Row: {
          category: string | null
          content: string
          created_at: string
          doctor_id: string | null
          id: string
          patient_id: string
          title: string
          updated_at: string
        }
        Insert: {
          category?: string | null
          content: string
          created_at?: string
          doctor_id?: string | null
          id?: string
          patient_id: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          content?: string
          created_at?: string
          doctor_id?: string | null
          id?: string
          patient_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guidelines_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "guidelines_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guidelines_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guidelines_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_member_invites: {
        Row: {
          channel: string
          claimed_at: string | null
          claimed_by_user_id: string | null
          created_at: string
          gym_member_id: string
          id: string
          sent_at: string | null
          token_hash: string
        }
        Insert: {
          channel: string
          claimed_at?: string | null
          claimed_by_user_id?: string | null
          created_at?: string
          gym_member_id: string
          id?: string
          sent_at?: string | null
          token_hash: string
        }
        Update: {
          channel?: string
          claimed_at?: string | null
          claimed_by_user_id?: string | null
          created_at?: string
          gym_member_id?: string
          id?: string
          sent_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "gym_member_invites_gym_member_id_fkey"
            columns: ["gym_member_id"]
            isOneToOne: false
            referencedRelation: "gym_members"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_members: {
        Row: {
          gym_id: string
          id: string
          joined_at: string | null
          last_seen_at: string | null
          patient_id: string
          source: string | null
          status: string
        }
        Insert: {
          gym_id: string
          id?: string
          joined_at?: string | null
          last_seen_at?: string | null
          patient_id: string
          source?: string | null
          status?: string
        }
        Update: {
          gym_id?: string
          id?: string
          joined_at?: string | null
          last_seen_at?: string | null
          patient_id?: string
          source?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "gym_members_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_members_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_owner_invites: {
        Row: {
          claimed_at: string | null
          claimed_by_user_id: string | null
          created_at: string
          created_by_admin: string
          expires_at: string
          gym_id: string
          id: string
          owner_name: string
          owner_phone: string
          sent_at: string | null
          token_hash: string
        }
        Insert: {
          claimed_at?: string | null
          claimed_by_user_id?: string | null
          created_at?: string
          created_by_admin: string
          expires_at: string
          gym_id: string
          id?: string
          owner_name: string
          owner_phone: string
          sent_at?: string | null
          token_hash: string
        }
        Update: {
          claimed_at?: string | null
          claimed_by_user_id?: string | null
          created_at?: string
          created_by_admin?: string
          expires_at?: string
          gym_id?: string
          id?: string
          owner_name?: string
          owner_phone?: string
          sent_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "gym_owner_invites_created_by_admin_fkey"
            columns: ["created_by_admin"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_owner_invites_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_retention_snapshots: {
        Row: {
          adoption_rate_pct: number
          app_active_churn_pct: number
          app_active_count: number
          app_inactive_churn_pct: number
          app_installed_count: number
          churn_diff_pct: number
          computed_at: string
          gym_id: string
          id: string
          snapshot_date: string
          total_members: number
          weekly_active_rate_pct: number
        }
        Insert: {
          adoption_rate_pct?: number
          app_active_churn_pct?: number
          app_active_count?: number
          app_inactive_churn_pct?: number
          app_installed_count?: number
          churn_diff_pct?: number
          computed_at?: string
          gym_id: string
          id?: string
          snapshot_date: string
          total_members?: number
          weekly_active_rate_pct?: number
        }
        Update: {
          adoption_rate_pct?: number
          app_active_churn_pct?: number
          app_active_count?: number
          app_inactive_churn_pct?: number
          app_installed_count?: number
          churn_diff_pct?: number
          computed_at?: string
          gym_id?: string
          id?: string
          snapshot_date?: string
          total_members?: number
          weekly_active_rate_pct?: number
        }
        Relationships: [
          {
            foreignKeyName: "gym_retention_snapshots_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_staff: {
        Row: {
          can_view_all_members: boolean
          gym_id: string
          id: string
          joined_at: string
          profile_id: string
          staff_role: string
        }
        Insert: {
          can_view_all_members?: boolean
          gym_id: string
          id?: string
          joined_at?: string
          profile_id: string
          staff_role: string
        }
        Update: {
          can_view_all_members?: boolean
          gym_id?: string
          id?: string
          joined_at?: string
          profile_id?: string
          staff_role?: string
        }
        Relationships: [
          {
            foreignKeyName: "gym_staff_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_staff_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      gyms: {
        Row: {
          city: string | null
          created_at: string
          id: string
          logo_url: string | null
          name: string
          owner_profile_id: string
          plan_tier: string
          primary_color: string | null
          slug: string
          state: string | null
          status: string
        }
        Insert: {
          city?: string | null
          created_at?: string
          id?: string
          logo_url?: string | null
          name: string
          owner_profile_id: string
          plan_tier?: string
          primary_color?: string | null
          slug: string
          state?: string | null
          status?: string
        }
        Update: {
          city?: string | null
          created_at?: string
          id?: string
          logo_url?: string | null
          name?: string
          owner_profile_id?: string
          plan_tier?: string
          primary_color?: string | null
          slug?: string
          state?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "gyms_owner_profile_id_fkey"
            columns: ["owner_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_exams: {
        Row: {
          created_at: string
          doctor_id: string | null
          exam_date: string
          file_url: string | null
          id: string
          lab_name: string | null
          notes: string | null
          patient_id: string
          results: Json
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          doctor_id?: string | null
          exam_date: string
          file_url?: string | null
          id?: string
          lab_name?: string | null
          notes?: string | null
          patient_id: string
          results?: Json
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          doctor_id?: string | null
          exam_date?: string
          file_url?: string | null
          id?: string
          lab_name?: string | null
          notes?: string | null
          patient_id?: string
          results?: Json
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_exams_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "lab_exams_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_exams_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_exams_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_followups: {
        Row: {
          completed_at: string | null
          created_at: string
          doctor_id: string | null
          due_at: string
          id: string
          note: string | null
          patient_id: string
          status: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          doctor_id?: string | null
          due_at: string
          id?: string
          note?: string | null
          patient_id: string
          status?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          doctor_id?: string | null
          due_at?: string
          id?: string
          note?: string | null
          patient_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_followups_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "lead_followups_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_followups_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_followups_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_notes: {
        Row: {
          created_at: string
          doctor_id: string | null
          id: string
          note: string
          patient_id: string
          source: string
        }
        Insert: {
          created_at?: string
          doctor_id?: string | null
          id?: string
          note: string
          patient_id: string
          source?: string
        }
        Update: {
          created_at?: string
          doctor_id?: string | null
          id?: string
          note?: string
          patient_id?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_notes_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "lead_notes_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_notes_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_notes_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_post_views: {
        Row: {
          content_id: string
          content_kind: string
          doctor_id: string
          id: string
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
          viewed_at: string
          viewer_profile: string | null
          viewer_session: string
        }
        Insert: {
          content_id: string
          content_kind: string
          doctor_id: string
          id?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          viewed_at?: string
          viewer_profile?: string | null
          viewer_session: string
        }
        Update: {
          content_id?: string
          content_kind?: string
          doctor_id?: string
          id?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          viewed_at?: string
          viewer_profile?: string | null
          viewer_session?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_post_views_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "marketplace_post_views_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_post_views_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_post_views_viewer_profile_fkey"
            columns: ["viewer_profile"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_share_events: {
        Row: {
          channel: string
          content_id: string
          content_kind: string
          created_at: string
          doctor_id: string
          id: string
        }
        Insert: {
          channel: string
          content_id: string
          content_kind: string
          created_at?: string
          doctor_id: string
          id?: string
        }
        Update: {
          channel?: string
          content_id?: string
          content_kind?: string
          created_at?: string
          doctor_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_share_events_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "marketplace_share_events_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_share_events_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_share_links: {
        Row: {
          channel: string | null
          click_count: number
          content_id: string
          content_kind: string
          created_at: string
          doctor_id: string
          last_clicked: string | null
          slug: string
          utm_campaign: string | null
        }
        Insert: {
          channel?: string | null
          click_count?: number
          content_id: string
          content_kind: string
          created_at?: string
          doctor_id: string
          last_clicked?: string | null
          slug: string
          utm_campaign?: string | null
        }
        Update: {
          channel?: string | null
          click_count?: number
          content_id?: string
          content_kind?: string
          created_at?: string
          doctor_id?: string
          last_clicked?: string | null
          slug?: string
          utm_campaign?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_share_links_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "marketplace_share_links_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_share_links_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      matchmaking_briefs: {
        Row: {
          anon_session_id: string | null
          budget_max_cents: number | null
          city: string | null
          consultation_mode: string | null
          created_at: string
          goal: string
          id: string
          patient_id: string | null
          preferences: string | null
          restrictions: string | null
          specialty: string
        }
        Insert: {
          anon_session_id?: string | null
          budget_max_cents?: number | null
          city?: string | null
          consultation_mode?: string | null
          created_at?: string
          goal: string
          id?: string
          patient_id?: string | null
          preferences?: string | null
          restrictions?: string | null
          specialty: string
        }
        Update: {
          anon_session_id?: string | null
          budget_max_cents?: number | null
          city?: string | null
          consultation_mode?: string | null
          created_at?: string
          goal?: string
          id?: string
          patient_id?: string | null
          preferences?: string | null
          restrictions?: string | null
          specialty?: string
        }
        Relationships: [
          {
            foreignKeyName: "matchmaking_briefs_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      matchmaking_matches: {
        Row: {
          brief_id: string
          contacted_at: string | null
          created_at: string
          doctor_id: string
          id: string
          rank: number
          reason: string
          score: number
          viewed_at: string | null
        }
        Insert: {
          brief_id: string
          contacted_at?: string | null
          created_at?: string
          doctor_id: string
          id?: string
          rank: number
          reason: string
          score: number
          viewed_at?: string | null
        }
        Update: {
          brief_id?: string
          contacted_at?: string | null
          created_at?: string
          doctor_id?: string
          id?: string
          rank?: number
          reason?: string
          score?: number
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "matchmaking_matches_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "matchmaking_briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matchmaking_matches_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "matchmaking_matches_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matchmaking_matches_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      me_export_log: {
        Row: {
          created_at: string
          id: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          user_id?: string
        }
        Relationships: []
      }
      meal_completions: {
        Row: {
          created_at: string
          date: string
          id: string
          patient_id: string
          plan_meal_id: string
        }
        Insert: {
          created_at?: string
          date?: string
          id?: string
          patient_id: string
          plan_meal_id: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          patient_id?: string
          plan_meal_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_completions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_completions_plan_meal_id_fkey"
            columns: ["plan_meal_id"]
            isOneToOne: false
            referencedRelation: "nutrition_plan_meals"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_templates: {
        Row: {
          created_at: string
          doctor_id: string
          id: string
          meal_type: string
          name: string
          payload: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          doctor_id: string
          id?: string
          meal_type: string
          name: string
          payload: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          doctor_id?: string
          id?: string
          meal_type?: string
          name?: string
          payload?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_templates_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "meal_templates_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_templates_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      milestone_claims: {
        Row: {
          claimed_at: string
          expires_at: string | null
          id: string
          milestone_code: string
          patient_id: string
          reward_kind: string
          reward_value: number
          source_id: string | null
          used_at: string | null
        }
        Insert: {
          claimed_at?: string
          expires_at?: string | null
          id?: string
          milestone_code: string
          patient_id: string
          reward_kind: string
          reward_value: number
          source_id?: string | null
          used_at?: string | null
        }
        Update: {
          claimed_at?: string
          expires_at?: string | null
          id?: string
          milestone_code?: string
          patient_id?: string
          reward_kind?: string
          reward_value?: number
          source_id?: string | null
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "milestone_claims_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_subscribers: {
        Row: {
          confirmed_at: string | null
          created_at: string
          email: string
          id: string
          lead_magnet: string | null
          name: string | null
          referrer_url: string | null
          source: string | null
          status: string
          unsubscribed_at: string | null
          updated_at: string
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        Insert: {
          confirmed_at?: string | null
          created_at?: string
          email: string
          id?: string
          lead_magnet?: string | null
          name?: string | null
          referrer_url?: string | null
          source?: string | null
          status?: string
          unsubscribed_at?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string
          email?: string
          id?: string
          lead_magnet?: string | null
          name?: string | null
          referrer_url?: string | null
          source?: string | null
          status?: string
          unsubscribed_at?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: []
      }
      notification_feed: {
        Row: {
          body: string | null
          category: string
          created_at: string
          href: string | null
          icon: string | null
          id: string
          profile_id: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          category: string
          created_at?: string
          href?: string | null
          icon?: string | null
          id?: string
          profile_id?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          category?: string
          created_at?: string
          href?: string | null
          icon?: string | null
          id?: string
          profile_id?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          actor_id: string
          created_at: string
          id: string
          read_at: string | null
          recipient_id: string
          target_id: string | null
          target_type: string | null
          type: string
        }
        Insert: {
          actor_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id: string
          target_id?: string | null
          target_type?: string | null
          type: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id?: string
          target_id?: string | null
          target_type?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_chat_usage: {
        Row: {
          date: string
          message_count: number
          patient_id: string
        }
        Insert: {
          date: string
          message_count?: number
          patient_id: string
        }
        Update: {
          date?: string
          message_count?: number
          patient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nutri_chat_usage_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      nutrition_plan_meals: {
        Row: {
          foods_json: Json
          id: string
          meal_type: string
          observations: string | null
          plan_id: string
          sort_order: number
          time: string | null
        }
        Insert: {
          foods_json?: Json
          id?: string
          meal_type: string
          observations?: string | null
          plan_id: string
          sort_order?: number
          time?: string | null
        }
        Update: {
          foods_json?: Json
          id?: string
          meal_type?: string
          observations?: string | null
          plan_id?: string
          sort_order?: number
          time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nutrition_plan_meals_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "nutrition_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      nutrition_plan_reviews: {
        Row: {
          created_at: string
          doctor_id: string
          id: string
          patient_id: string
          plan_id: string
          summary: string
        }
        Insert: {
          created_at?: string
          doctor_id: string
          id?: string
          patient_id: string
          plan_id: string
          summary: string
        }
        Update: {
          created_at?: string
          doctor_id?: string
          id?: string
          patient_id?: string
          plan_id?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "nutrition_plan_reviews_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "nutrition_plan_reviews_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutrition_plan_reviews_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutrition_plan_reviews_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutrition_plan_reviews_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "nutrition_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      nutrition_plans: {
        Row: {
          ai_generation_params: Json | null
          ai_prompt_version: string | null
          alerts_json: Json | null
          created_at: string
          day_targets_json: Json | null
          doctor_id: string | null
          generated_at: string | null
          id: string
          last_reviewed_at: string | null
          patient_id: string
          review_count: number
          shopping_list_json: Json | null
          source: string
          title: string
          updated_at: string
          valid_from: string
          valid_until: string | null
        }
        Insert: {
          ai_generation_params?: Json | null
          ai_prompt_version?: string | null
          alerts_json?: Json | null
          created_at?: string
          day_targets_json?: Json | null
          doctor_id?: string | null
          generated_at?: string | null
          id?: string
          last_reviewed_at?: string | null
          patient_id: string
          review_count?: number
          shopping_list_json?: Json | null
          source?: string
          title: string
          updated_at?: string
          valid_from: string
          valid_until?: string | null
        }
        Update: {
          ai_generation_params?: Json | null
          ai_prompt_version?: string | null
          alerts_json?: Json | null
          created_at?: string
          day_targets_json?: Json | null
          doctor_id?: string | null
          generated_at?: string | null
          id?: string
          last_reviewed_at?: string | null
          patient_id?: string
          review_count?: number
          shopping_list_json?: Json | null
          source?: string
          title?: string
          updated_at?: string
          valid_from?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nutrition_plans_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "nutrition_plans_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutrition_plans_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutrition_plans_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_invitations: {
        Row: {
          consumed_at: string | null
          created_at: string
          doctor_id: string
          expires_at: string
          id: string
          patient_id: string
          superseded_at: string | null
          token_hash: string
        }
        Insert: {
          consumed_at?: string | null
          created_at?: string
          doctor_id: string
          expires_at: string
          id?: string
          patient_id: string
          superseded_at?: string | null
          token_hash: string
        }
        Update: {
          consumed_at?: string | null
          created_at?: string
          doctor_id?: string
          expires_at?: string
          id?: string
          patient_id?: string
          superseded_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_invitations_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "patient_invitations_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_invitations_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_invitations_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_memory: {
        Row: {
          confidence: number | null
          created_at: string
          expires_at: string | null
          id: number
          key: string
          patient_id: string
          source: string
          updated_at: string
          value: string
        }
        Insert: {
          confidence?: number | null
          created_at?: string
          expires_at?: string | null
          id?: number
          key: string
          patient_id: string
          source: string
          updated_at?: string
          value: string
        }
        Update: {
          confidence?: number | null
          created_at?: string
          expires_at?: string | null
          id?: number
          key?: string
          patient_id?: string
          source?: string
          updated_at?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_memory_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_milestones: {
        Row: {
          completed_at: string | null
          created_at: string
          doctor_id: string | null
          due_date: string
          id: string
          kind: string
          notes: string | null
          patient_id: string
          title: string
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          doctor_id?: string | null
          due_date: string
          id?: string
          kind?: string
          notes?: string | null
          patient_id: string
          title: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          doctor_id?: string | null
          due_date?: string
          id?: string
          kind?: string
          notes?: string | null
          patient_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_milestones_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "patient_milestones_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_milestones_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_milestones_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_rewards: {
        Row: {
          created_at: string
          expires_at: string | null
          external_ref: string | null
          granted_at: string | null
          id: string
          notes: string | null
          patient_id: string
          reward_payload: Json
          reward_type: string
          source_id: string | null
          source_type: string
          status: string
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          external_ref?: string | null
          granted_at?: string | null
          id?: string
          notes?: string | null
          patient_id: string
          reward_payload: Json
          reward_type: string
          source_id?: string | null
          source_type: string
          status?: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          external_ref?: string | null
          granted_at?: string | null
          id?: string
          notes?: string | null
          patient_id?: string
          reward_payload?: Json
          reward_type?: string
          source_id?: string | null
          source_type?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_rewards_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_subscription_pending_changes: {
        Row: {
          applied: boolean
          change_type: string
          created_at: string
          doctor_id: string
          effective_at: string
          id: string
          subscription_id: string
        }
        Insert: {
          applied?: boolean
          change_type: string
          created_at?: string
          doctor_id: string
          effective_at: string
          id?: string
          subscription_id: string
        }
        Update: {
          applied?: boolean
          change_type?: string
          created_at?: string
          doctor_id?: string
          effective_at?: string
          id?: string
          subscription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_subscription_pending_changes_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "patient_subscription_pending_changes_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_subscription_pending_changes_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_subscription_pending_changes_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "patient_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_subscriptions: {
        Row: {
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          next_charge_at: string | null
          patient_id: string
          status: string
          total_cents: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          next_charge_at?: string | null
          patient_id: string
          status: string
          total_cents?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          next_charge_at?: string | null
          patient_id?: string
          status?: string
          total_cents?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_subscriptions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          _level_backup_pre_v3: number | null
          activity_level: string | null
          assigned_doctor_id: string | null
          birth_date: string | null
          body_focus_priorities: Json
          body_focus_regions: string[]
          contraindications: string[] | null
          created_at: string
          current_weight_kg: number | null
          dashboard_layout: Json | null
          dietary_restrictions: string[]
          goal: string | null
          height_cm: number | null
          id: string
          junction_user_id: string | null
          last_nutrition_regen_at: string | null
          last_workout_regen_at: string | null
          level: number
          master_consultations_quota_month: string | null
          master_consultations_used_count: number
          motivations: string[]
          needs_master_selection: boolean
          nickname: string | null
          nutrition_goal: string | null
          observations: string | null
          onboarding_completed_at: string | null
          pending_change_doctor_id: string | null
          pending_change_fee_payment_id: string | null
          pending_change_requested_at: string | null
          profile_id: string
          referral_code: string | null
          sex: string | null
          somatotype: string | null
          streak_saves_quota_month: string | null
          streak_saves_used_count: number
          starter_nutrition_level: number | null
          starter_plan_whatsapp_opt_in: boolean
          starter_training_level: number | null
          subscription_expires_at: string | null
          subscription_started_at: string | null
          subscription_tier: string
          target_date: string | null
          target_weight_kg: number | null
          training_days_per_week: number | null
          training_environment: string | null
          tokens_30d_recalc_at: string | null
          tokens_balance: number
          tokens_earned_30d: number
          xp: number
        }
        Insert: {
          _level_backup_pre_v3?: number | null
          activity_level?: string | null
          assigned_doctor_id?: string | null
          birth_date?: string | null
          body_focus_priorities?: Json
          body_focus_regions?: string[]
          contraindications?: string[] | null
          created_at?: string
          current_weight_kg?: number | null
          dashboard_layout?: Json | null
          dietary_restrictions?: string[]
          goal?: string | null
          height_cm?: number | null
          id?: string
          junction_user_id?: string | null
          last_nutrition_regen_at?: string | null
          last_workout_regen_at?: string | null
          level?: number
          master_consultations_quota_month?: string | null
          master_consultations_used_count?: number
          motivations?: string[]
          needs_master_selection?: boolean
          nickname?: string | null
          nutrition_goal?: string | null
          observations?: string | null
          onboarding_completed_at?: string | null
          pending_change_doctor_id?: string | null
          pending_change_fee_payment_id?: string | null
          pending_change_requested_at?: string | null
          profile_id: string
          referral_code?: string | null
          sex?: string | null
          somatotype?: string | null
          streak_saves_quota_month?: string | null
          streak_saves_used_count?: number
          starter_nutrition_level?: number | null
          starter_plan_whatsapp_opt_in?: boolean
          starter_training_level?: number | null
          subscription_expires_at?: string | null
          subscription_started_at?: string | null
          subscription_tier?: string
          target_date?: string | null
          target_weight_kg?: number | null
          training_days_per_week?: number | null
          training_environment?: string | null
          tokens_30d_recalc_at?: string | null
          tokens_balance?: number
          tokens_earned_30d?: number
          xp?: number
        }
        Update: {
          _level_backup_pre_v3?: number | null
          activity_level?: string | null
          assigned_doctor_id?: string | null
          birth_date?: string | null
          body_focus_priorities?: Json
          body_focus_regions?: string[]
          contraindications?: string[] | null
          created_at?: string
          current_weight_kg?: number | null
          dashboard_layout?: Json | null
          dietary_restrictions?: string[]
          goal?: string | null
          height_cm?: number | null
          id?: string
          junction_user_id?: string | null
          last_nutrition_regen_at?: string | null
          last_workout_regen_at?: string | null
          level?: number
          master_consultations_quota_month?: string | null
          master_consultations_used_count?: number
          motivations?: string[]
          needs_master_selection?: boolean
          nickname?: string | null
          nutrition_goal?: string | null
          observations?: string | null
          onboarding_completed_at?: string | null
          pending_change_doctor_id?: string | null
          pending_change_fee_payment_id?: string | null
          pending_change_requested_at?: string | null
          profile_id?: string
          referral_code?: string | null
          sex?: string | null
          somatotype?: string | null
          streak_saves_quota_month?: string | null
          streak_saves_used_count?: number
          starter_nutrition_level?: number | null
          starter_plan_whatsapp_opt_in?: boolean
          starter_training_level?: number | null
          subscription_expires_at?: string | null
          subscription_started_at?: string | null
          subscription_tier?: string
          target_date?: string | null
          target_weight_kg?: number | null
          training_days_per_week?: number | null
          training_environment?: string | null
          tokens_30d_recalc_at?: string | null
          tokens_balance?: number
          tokens_earned_30d?: number
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "patients_assigned_doctor_id_fkey"
            columns: ["assigned_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "patients_assigned_doctor_id_fkey"
            columns: ["assigned_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patients_assigned_doctor_id_fkey"
            columns: ["assigned_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patients_pending_change_doctor_id_fkey"
            columns: ["pending_change_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "patients_pending_change_doctor_id_fkey"
            columns: ["pending_change_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patients_pending_change_doctor_id_fkey"
            columns: ["pending_change_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patients_pending_change_fee_payment_id_fkey"
            columns: ["pending_change_fee_payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patients_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          abacatepay_id: string | null
          abacatepay_link: string | null
          amount: number
          appointment_id: string | null
          billing_period: string
          boleto_barcode: string | null
          boleto_due_date: string | null
          boleto_url: string | null
          checkout_amount_cents: number | null
          checkout_currency: string | null
          created_at: string
          customer_country: string | null
          display_amount_cents: number | null
          display_currency: string | null
          external_id: string | null
          id: string
          late_fees_amount: number
          paid_at: string | null
          payment_method: string
          period_end: string | null
          period_start: string | null
          pix_brcode: string | null
          pix_brcode_base64: string | null
          pricing_country: string | null
          provider: string | null
          provider_checkout_url: string | null
          provider_customer_id: string | null
          provider_payment_id: string | null
          provider_status: string | null
          provider_subscription_id: string | null
          status: string
          subscription_id: string | null
          updated_at: string
        }
        Insert: {
          abacatepay_id?: string | null
          abacatepay_link?: string | null
          amount: number
          appointment_id?: string | null
          billing_period?: string
          boleto_barcode?: string | null
          boleto_due_date?: string | null
          boleto_url?: string | null
          checkout_amount_cents?: number | null
          checkout_currency?: string | null
          created_at?: string
          customer_country?: string | null
          display_amount_cents?: number | null
          display_currency?: string | null
          external_id?: string | null
          id?: string
          late_fees_amount?: number
          paid_at?: string | null
          payment_method?: string
          period_end?: string | null
          period_start?: string | null
          pix_brcode?: string | null
          pix_brcode_base64?: string | null
          pricing_country?: string | null
          provider?: string | null
          provider_checkout_url?: string | null
          provider_customer_id?: string | null
          provider_payment_id?: string | null
          provider_status?: string | null
          provider_subscription_id?: string | null
          status?: string
          subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          abacatepay_id?: string | null
          abacatepay_link?: string | null
          amount?: number
          appointment_id?: string | null
          billing_period?: string
          boleto_barcode?: string | null
          boleto_due_date?: string | null
          boleto_url?: string | null
          checkout_amount_cents?: number | null
          checkout_currency?: string | null
          created_at?: string
          customer_country?: string | null
          display_amount_cents?: number | null
          display_currency?: string | null
          external_id?: string | null
          id?: string
          late_fees_amount?: number
          paid_at?: string | null
          payment_method?: string
          period_end?: string | null
          period_start?: string | null
          pix_brcode?: string | null
          pix_brcode_base64?: string | null
          pricing_country?: string | null
          provider?: string | null
          provider_checkout_url?: string | null
          provider_customer_id?: string | null
          provider_payment_id?: string | null
          provider_status?: string | null
          provider_subscription_id?: string | null
          status?: string
          subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "patient_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_templates: {
        Row: {
          ai_model: string | null
          ai_prompt_ver: string
          created_at: string
          id: string
          is_blacklisted: boolean
          kind: string
          last_used_at: string
          payload: Json
          signature_data: Json
          signature_hash: string
          usage_count: number
        }
        Insert: {
          ai_model?: string | null
          ai_prompt_ver: string
          created_at?: string
          id?: string
          is_blacklisted?: boolean
          kind: string
          last_used_at?: string
          payload: Json
          signature_data: Json
          signature_hash: string
          usage_count?: number
        }
        Update: {
          ai_model?: string | null
          ai_prompt_ver?: string
          created_at?: string
          id?: string
          is_blacklisted?: boolean
          kind?: string
          last_used_at?: string
          payload?: Json
          signature_data?: Json
          signature_hash?: string
          usage_count?: number
        }
        Relationships: []
      }
      planner_events: {
        Row: {
          completed_at: string | null
          created_at: string
          description: string | null
          doctor_id: string
          event_date: string
          event_time: string | null
          event_type: string
          id: string
          patient_id: string | null
          priority: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          description?: string | null
          doctor_id: string
          event_date: string
          event_time?: string | null
          event_type?: string
          id?: string
          patient_id?: string | null
          priority?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          description?: string | null
          doctor_id?: string
          event_date?: string
          event_time?: string | null
          event_type?: string
          id?: string
          patient_id?: string | null
          priority?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "planner_events_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "planner_events_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planner_events_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planner_events_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_credentials: {
        Row: {
          country: string
          created_at: string
          credential_number: string
          credential_type: string
          doctor_id: string
          document_url: string | null
          expires_at: string | null
          id: string
          issuing_body: string | null
          scope_json: Json
          verification_status: string
          verified_at: string | null
        }
        Insert: {
          country: string
          created_at?: string
          credential_number: string
          credential_type: string
          doctor_id: string
          document_url?: string | null
          expires_at?: string | null
          id?: string
          issuing_body?: string | null
          scope_json?: Json
          verification_status?: string
          verified_at?: string | null
        }
        Update: {
          country?: string
          created_at?: string
          credential_number?: string
          credential_type?: string
          doctor_id?: string
          document_url?: string | null
          expires_at?: string | null
          id?: string
          issuing_body?: string | null
          scope_json?: Json
          verification_status?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "professional_credentials_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          accent_preference: string | null
          avatar_url: string | null
          bio: string | null
          city: string | null
          claim_status: string
          cockpit_intro_seen: boolean
          country: string | null
          cpf: string | null
          created_at: string
          created_by_doctor_id: string | null
          measurement_system: string
          national_id: string | null
          national_id_type: string | null
          timezone: string | null
          deleted_at: string | null
          id: string
          is_demo: boolean
          is_public: boolean
          last_seen_update_at: string | null
          locale: string
          name: string
          phone: string | null
          public_badges: Json
          public_badges_visible: boolean
          pwa_installed_at: string | null
          push_appointment_reminder_enabled: boolean
          push_checkin_reminder_enabled: boolean
          push_opt_in: boolean
          push_quest_available_enabled: boolean
          push_streak_at_risk_enabled: boolean
          reduce_motion_override: string | null
          rg: string | null
          role: string
          state: string | null
          subscription_started_at: string | null
          subscription_tier: string
          theme_preference: string | null
          tutorial_completed_at: string | null
          unlocked_cosmetics: Json
          updated_at: string
          user_id: string | null
          weekly_recap_enabled: boolean
        }
        Insert: {
          accent_preference?: string | null
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          claim_status?: string
          cockpit_intro_seen?: boolean
          country?: string | null
          cpf?: string | null
          created_at?: string
          created_by_doctor_id?: string | null
          deleted_at?: string | null
          id?: string
          is_demo?: boolean
          is_public?: boolean
          last_seen_update_at?: string | null
          locale?: string
          measurement_system?: string
          name: string
          national_id?: string | null
          national_id_type?: string | null
          timezone?: string | null
          phone?: string | null
          public_badges?: Json
          public_badges_visible?: boolean
          pwa_installed_at?: string | null
          push_appointment_reminder_enabled?: boolean
          push_checkin_reminder_enabled?: boolean
          push_opt_in?: boolean
          push_quest_available_enabled?: boolean
          push_streak_at_risk_enabled?: boolean
          reduce_motion_override?: string | null
          rg?: string | null
          role: string
          state?: string | null
          subscription_started_at?: string | null
          subscription_tier?: string
          theme_preference?: string | null
          tutorial_completed_at?: string | null
          unlocked_cosmetics?: Json
          updated_at?: string
          user_id?: string | null
          weekly_recap_enabled?: boolean
        }
        Update: {
          accent_preference?: string | null
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          claim_status?: string
          cockpit_intro_seen?: boolean
          country?: string | null
          cpf?: string | null
          created_at?: string
          created_by_doctor_id?: string | null
          deleted_at?: string | null
          id?: string
          is_demo?: boolean
          is_public?: boolean
          last_seen_update_at?: string | null
          locale?: string
          measurement_system?: string
          name?: string
          national_id?: string | null
          national_id_type?: string | null
          timezone?: string | null
          phone?: string | null
          public_badges?: Json
          public_badges_visible?: boolean
          pwa_installed_at?: string | null
          push_appointment_reminder_enabled?: boolean
          push_checkin_reminder_enabled?: boolean
          push_opt_in?: boolean
          push_quest_available_enabled?: boolean
          push_streak_at_risk_enabled?: boolean
          reduce_motion_override?: string | null
          rg?: string | null
          role?: string
          state?: string | null
          subscription_started_at?: string | null
          subscription_tier?: string
          theme_preference?: string | null
          tutorial_completed_at?: string | null
          unlocked_cosmetics?: Json
          updated_at?: string
          user_id?: string | null
          weekly_recap_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "profiles_created_by_doctor_id_fkey"
            columns: ["created_by_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "profiles_created_by_doctor_id_fkey"
            columns: ["created_by_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_created_by_doctor_id_fkey"
            columns: ["created_by_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      progress_photos: {
        Row: {
          angle: string
          created_at: string
          id: string
          image_url: string
          notes: string | null
          patient_id: string
          taken_at: string
          weight_kg: number | null
        }
        Insert: {
          angle?: string
          created_at?: string
          id?: string
          image_url: string
          notes?: string | null
          patient_id: string
          taken_at: string
          weight_kg?: number | null
        }
        Update: {
          angle?: string
          created_at?: string
          id?: string
          image_url?: string
          notes?: string | null
          patient_id?: string
          taken_at?: string
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "progress_photos_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      push_dispatches: {
        Row: {
          body: string
          click_action: string | null
          delivery_status: string
          id: string
          sent_at: string
          title: string
          trigger_type: string
          user_id: string
        }
        Insert: {
          body: string
          click_action?: string | null
          delivery_status?: string
          id?: string
          sent_at?: string
          title: string
          trigger_type: string
          user_id: string
        }
        Update: {
          body?: string
          click_action?: string | null
          delivery_status?: string
          id?: string
          sent_at?: string
          title?: string
          trigger_type?: string
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          enabled: boolean
          endpoint: string
          id: string
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          enabled?: boolean
          endpoint: string
          id?: string
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          enabled?: boolean
          endpoint?: string
          id?: string
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      quest_templates: {
        Row: {
          category: string
          completion_check: Json
          created_at: string
          description: string
          difficulty: string
          id: string
          is_active: boolean
          reward_tokens: number
          slug: string
          tier_floor: string
          title: string
        }
        Insert: {
          category: string
          completion_check: Json
          created_at?: string
          description: string
          difficulty: string
          id?: string
          is_active?: boolean
          reward_tokens: number
          slug: string
          tier_floor?: string
          title: string
        }
        Update: {
          category?: string
          completion_check?: Json
          created_at?: string
          description?: string
          difficulty?: string
          id?: string
          is_active?: boolean
          reward_tokens?: number
          slug?: string
          tier_floor?: string
          title?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          code: string
          created_at: string
          id: string
          referred_id: string
          referrer_id: string
          reward_claimed: boolean
          status: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          referred_id: string
          referrer_id: string
          reward_claimed?: boolean
          status?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          referred_id?: string
          referrer_id?: string
          reward_claimed?: boolean
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_referred_id_fkey"
            columns: ["referred_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      session_templates: {
        Row: {
          created_at: string
          doctor_id: string
          id: string
          name: string
          payload: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          doctor_id: string
          id?: string
          name: string
          payload: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          doctor_id?: string
          id?: string
          name?: string
          payload?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_templates_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "session_templates_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_templates_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      share_link_clicks: {
        Row: {
          clicked_at: string
          ip_hash: string
          share_link_id: string
        }
        Insert: {
          clicked_at?: string
          ip_hash: string
          share_link_id: string
        }
        Update: {
          clicked_at?: string
          ip_hash?: string
          share_link_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "share_link_clicks_share_link_id_fkey"
            columns: ["share_link_id"]
            isOneToOne: false
            referencedRelation: "share_links"
            referencedColumns: ["id"]
          },
        ]
      }
      share_links: {
        Row: {
          click_count: number
          created_at: string
          credited_at: string | null
          first_clicked_at: string | null
          id: string
          owner_ip_hash: string | null
          patient_id: string
          surface: string
          surface_id: string | null
          unique_click_count: number
        }
        Insert: {
          click_count?: number
          created_at?: string
          credited_at?: string | null
          first_clicked_at?: string | null
          id?: string
          owner_ip_hash?: string | null
          patient_id: string
          surface: string
          surface_id?: string | null
          unique_click_count?: number
        }
        Update: {
          click_count?: number
          created_at?: string
          credited_at?: string | null
          first_clicked_at?: string | null
          id?: string
          owner_ip_hash?: string | null
          patient_id?: string
          surface?: string
          surface_id?: string | null
          unique_click_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "share_links_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      signup_attempts: {
        Row: {
          created_at: string
          id: number
          ip_hash: string
          outcome: string
        }
        Insert: {
          created_at?: string
          id?: number
          ip_hash: string
          outcome: string
        }
        Update: {
          created_at?: string
          id?: number
          ip_hash?: string
          outcome?: string
        }
        Relationships: []
      }
      specialist_assignments: {
        Row: {
          created_at: string
          doctor_id: string
          end_reason: string | null
          ended_at: string | null
          id: string
          monthly_apex_amount_cents: number
          monthly_specialist_amount_cents: number
          notes: string | null
          patient_id: string
          started_at: string
          subscription_id: string | null
          tier: string
        }
        Insert: {
          created_at?: string
          doctor_id: string
          end_reason?: string | null
          ended_at?: string | null
          id?: string
          monthly_apex_amount_cents: number
          monthly_specialist_amount_cents: number
          notes?: string | null
          patient_id: string
          started_at?: string
          subscription_id?: string | null
          tier: string
        }
        Update: {
          created_at?: string
          doctor_id?: string
          end_reason?: string | null
          ended_at?: string | null
          id?: string
          monthly_apex_amount_cents?: number
          monthly_specialist_amount_cents?: number
          notes?: string | null
          patient_id?: string
          started_at?: string
          subscription_id?: string | null
          tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "specialist_assignments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "specialist_assignments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "specialist_assignments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "specialist_assignments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "specialist_assignments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "patient_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      specialist_earnings: {
        Row: {
          apex_amount_cents: number
          created_at: string
          doctor_id: string
          earned_at: string
          gross_amount_cents: number
          id: string
          notes: string | null
          paid_out_at: string | null
          patient_id: string | null
          payout_id: string | null
          reserve_amount_cents: number
          source_assignment_id: string | null
          source_payment_id: string | null
          source_type: string
          specialist_amount_cents: number
        }
        Insert: {
          apex_amount_cents: number
          created_at?: string
          doctor_id: string
          earned_at?: string
          gross_amount_cents: number
          id?: string
          notes?: string | null
          paid_out_at?: string | null
          patient_id?: string | null
          payout_id?: string | null
          reserve_amount_cents?: number
          source_assignment_id?: string | null
          source_payment_id?: string | null
          source_type: string
          specialist_amount_cents: number
        }
        Update: {
          apex_amount_cents?: number
          created_at?: string
          doctor_id?: string
          earned_at?: string
          gross_amount_cents?: number
          id?: string
          notes?: string | null
          paid_out_at?: string | null
          patient_id?: string | null
          payout_id?: string | null
          reserve_amount_cents?: number
          source_assignment_id?: string | null
          source_payment_id?: string | null
          source_type?: string
          specialist_amount_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "specialist_earnings_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "specialist_earnings_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "specialist_earnings_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "specialist_earnings_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "specialist_earnings_payout_fk"
            columns: ["payout_id"]
            isOneToOne: false
            referencedRelation: "specialist_payouts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "specialist_earnings_source_assignment_id_fkey"
            columns: ["source_assignment_id"]
            isOneToOne: false
            referencedRelation: "specialist_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "specialist_earnings_source_payment_id_fkey"
            columns: ["source_payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      specialist_messages: {
        Row: {
          created_at: string
          dismissed_at: string | null
          doctor_id: string
          draft_content: string
          final_content: string | null
          id: string
          patient_id: string
          reviewed_at: string | null
          seen_at: string | null
          sent_at: string | null
          status: string
          trigger_payload: Json | null
          trigger_type: string
        }
        Insert: {
          created_at?: string
          dismissed_at?: string | null
          doctor_id: string
          draft_content: string
          final_content?: string | null
          id?: string
          patient_id: string
          reviewed_at?: string | null
          seen_at?: string | null
          sent_at?: string | null
          status?: string
          trigger_payload?: Json | null
          trigger_type: string
        }
        Update: {
          created_at?: string
          dismissed_at?: string | null
          doctor_id?: string
          draft_content?: string
          final_content?: string | null
          id?: string
          patient_id?: string
          reviewed_at?: string | null
          seen_at?: string | null
          sent_at?: string | null
          status?: string
          trigger_payload?: Json | null
          trigger_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "specialist_messages_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "specialist_messages_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "specialist_messages_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "specialist_messages_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      specialist_payouts: {
        Row: {
          created_at: string
          doctor_id: string
          earnings_count: number
          failure_reason: string | null
          id: string
          notes: string | null
          paid_at: string | null
          period_end: string
          period_start: string
          pix_key: string | null
          pix_key_type: string | null
          receipt_url: string | null
          scheduled_for: string | null
          status: string
          total_apex_cents: number
          total_gross_cents: number
          total_specialist_cents: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          doctor_id: string
          earnings_count?: number
          failure_reason?: string | null
          id?: string
          notes?: string | null
          paid_at?: string | null
          period_end: string
          period_start: string
          pix_key?: string | null
          pix_key_type?: string | null
          receipt_url?: string | null
          scheduled_for?: string | null
          status?: string
          total_apex_cents: number
          total_gross_cents: number
          total_specialist_cents: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          doctor_id?: string
          earnings_count?: number
          failure_reason?: string | null
          id?: string
          notes?: string | null
          paid_at?: string | null
          period_end?: string
          period_start?: string
          pix_key?: string | null
          pix_key_type?: string | null
          receipt_url?: string | null
          scheduled_for?: string | null
          status?: string
          total_apex_cents?: number
          total_gross_cents?: number
          total_specialist_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "specialist_payouts_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "specialist_payouts_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "specialist_payouts_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      specialty_pricing_rules: {
        Row: {
          active: boolean
          created_at: string
          display_name: string
          max_price_cents: number
          min_price_cents: number
          platform_fee_pct: number
          specialty: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          display_name: string
          max_price_cents: number
          min_price_cents: number
          platform_fee_pct: number
          specialty: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          display_name?: string
          max_price_cents?: number
          min_price_cents?: number
          platform_fee_pct?: number
          specialty?: string
          updated_at?: string
        }
        Relationships: []
      }
      specialty_tags: {
        Row: {
          created_at: string
          emoji: string | null
          id: string
          label: string
          slug: string
          sort_order: number
          specialty: string
        }
        Insert: {
          created_at?: string
          emoji?: string | null
          id?: string
          label: string
          slug: string
          sort_order?: number
          specialty: string
        }
        Update: {
          created_at?: string
          emoji?: string | null
          id?: string
          label?: string
          slug?: string
          sort_order?: number
          specialty?: string
        }
        Relationships: []
      }
      streak_save_events: {
        Row: {
          cost_tokens: number
          id: string
          patient_id: string
          saved_date: string
          used_at: string
          was_nth_save_of_month: number
        }
        Insert: {
          cost_tokens: number
          id?: string
          patient_id: string
          saved_date: string
          used_at?: string
          was_nth_save_of_month: number
        }
        Update: {
          cost_tokens?: number
          id?: string
          patient_id?: string
          saved_date?: string
          used_at?: string
          was_nth_save_of_month?: number
        }
        Relationships: [
          {
            foreignKeyName: "streak_save_events_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      starter_plan_activations: {
        Row: {
          created_at: string
          engine_version: string
          error_json: Json | null
          id: string
          nutrition_level: number
          nutrition_plan_id: string | null
          patient_id: string
          status: string
          training_level: number
          updated_at: string
          valid_from: string
          valid_until: string
          whatsapp_receipts: Json
          whatsapp_status: string
          workout_plan_ids: string[]
        }
        Insert: {
          created_at?: string
          engine_version: string
          error_json?: Json | null
          id?: string
          nutrition_level: number
          nutrition_plan_id?: string | null
          patient_id: string
          status?: string
          training_level: number
          updated_at?: string
          valid_from: string
          valid_until: string
          whatsapp_receipts?: Json
          whatsapp_status?: string
          workout_plan_ids?: string[]
        }
        Update: {
          created_at?: string
          engine_version?: string
          error_json?: Json | null
          id?: string
          nutrition_level?: number
          nutrition_plan_id?: string | null
          patient_id?: string
          status?: string
          training_level?: number
          updated_at?: string
          valid_from?: string
          valid_until?: string
          whatsapp_receipts?: Json
          whatsapp_status?: string
          workout_plan_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "starter_plan_activations_nutrition_plan_id_fkey"
            columns: ["nutrition_plan_id"]
            isOneToOne: false
            referencedRelation: "nutrition_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "starter_plan_activations_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: true
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_events: {
        Row: {
          actor_profile_id: string | null
          created_at: string
          from_tier: string | null
          id: string
          notes: string | null
          patient_id: string
          reason: string
          to_tier: string
        }
        Insert: {
          actor_profile_id?: string | null
          created_at?: string
          from_tier?: string | null
          id?: string
          notes?: string | null
          patient_id: string
          reason: string
          to_tier: string
        }
        Update: {
          actor_profile_id?: string | null
          created_at?: string
          from_tier?: string | null
          id?: string
          notes?: string | null
          patient_id?: string
          reason?: string
          to_tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_events_actor_profile_id_fkey"
            columns: ["actor_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_events_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      supplements: {
        Row: {
          active: boolean
          created_at: string
          doctor_id: string | null
          dosage: string | null
          duration: string | null
          end_date: string | null
          frequency: string | null
          goal: string | null
          id: string
          name: string
          observations: string | null
          patient_id: string
          start_date: string | null
          timing: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          doctor_id?: string | null
          dosage?: string | null
          duration?: string | null
          end_date?: string | null
          frequency?: string | null
          goal?: string | null
          id?: string
          name: string
          observations?: string | null
          patient_id: string
          start_date?: string | null
          timing?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          doctor_id?: string | null
          dosage?: string | null
          duration?: string | null
          end_date?: string | null
          frequency?: string | null
          goal?: string | null
          id?: string
          name?: string
          observations?: string | null
          patient_id?: string
          start_date?: string | null
          timing?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplements_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "supplements_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplements_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplements_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      taco_reference: {
        Row: {
          carbs_g_per_100g: number
          category: string | null
          created_at: string | null
          fat_g_per_100g: number
          fiber_g_per_100g: number | null
          id: number
          kcal_per_100g: number
          name_normalized: string
          name_pt: string
          protein_g_per_100g: number
          sodium_mg_per_100g: number | null
          source: string
          source_url: string | null
          source_version: string | null
          taco_id: string | null
        }
        Insert: {
          carbs_g_per_100g: number
          category?: string | null
          created_at?: string | null
          fat_g_per_100g: number
          fiber_g_per_100g?: number | null
          id?: number
          kcal_per_100g: number
          name_normalized: string
          name_pt: string
          protein_g_per_100g: number
          sodium_mg_per_100g?: number | null
          source?: string
          source_url?: string | null
          source_version?: string | null
          taco_id?: string | null
        }
        Update: {
          carbs_g_per_100g?: number
          category?: string | null
          created_at?: string | null
          fat_g_per_100g?: number
          fiber_g_per_100g?: number | null
          id?: number
          kcal_per_100g?: number
          name_normalized?: string
          name_pt?: string
          protein_g_per_100g?: number
          sodium_mg_per_100g?: number | null
          source?: string
          source_url?: string | null
          source_version?: string | null
          taco_id?: string | null
        }
        Relationships: []
      }
      tbyb_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          role: string
          session_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          role: string
          session_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          role?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tbyb_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "tbyb_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      tbyb_outcomes: {
        Row: {
          decided_at: string
          decision: string
          doctor_note: string | null
          session_id: string
        }
        Insert: {
          decided_at?: string
          decision: string
          doctor_note?: string | null
          session_id: string
        }
        Update: {
          decided_at?: string
          decision?: string
          doctor_note?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tbyb_outcomes_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "tbyb_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      tbyb_sessions: {
        Row: {
          anon_session_id: string | null
          brief_id: string | null
          doctor_id: string
          id: string
          max_duration_min: number
          max_messages: number
          message_count: number
          patient_id: string | null
          reviewed_at: string | null
          started_at: string
          status: string
          summary: string | null
        }
        Insert: {
          anon_session_id?: string | null
          brief_id?: string | null
          doctor_id: string
          id?: string
          max_duration_min?: number
          max_messages?: number
          message_count?: number
          patient_id?: string | null
          reviewed_at?: string | null
          started_at?: string
          status?: string
          summary?: string | null
        }
        Update: {
          anon_session_id?: string | null
          brief_id?: string | null
          doctor_id?: string
          id?: string
          max_duration_min?: number
          max_messages?: number
          message_count?: number
          patient_id?: string | null
          reviewed_at?: string | null
          started_at?: string
          status?: string
          summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tbyb_sessions_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "matchmaking_briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tbyb_sessions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "tbyb_sessions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tbyb_sessions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tbyb_sessions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      token_transactions: {
        Row: {
          created_at: string
          delta: number
          id: string
          meta_json: Json
          patient_id: string
          reason: string
          source_id: string | null
          source_kind: string | null
        }
        Insert: {
          created_at?: string
          delta: number
          id?: string
          meta_json?: Json
          patient_id: string
          reason: string
          source_id?: string | null
          source_kind?: string | null
        }
        Update: {
          created_at?: string
          delta?: number
          id?: string
          meta_json?: Json
          patient_id?: string
          reason?: string
          source_id?: string | null
          source_kind?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "token_transactions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      trophies: {
        Row: {
          category: string
          color: string
          description: string | null
          display_order: number
          id: string
          label: string
          threshold: number
        }
        Insert: {
          category: string
          color?: string
          description?: string | null
          display_order?: number
          id: string
          label: string
          threshold: number
        }
        Update: {
          category?: string
          color?: string
          description?: string | null
          display_order?: number
          id?: string
          label?: string
          threshold?: number
        }
        Relationships: []
      }
      tutorial_chapters: {
        Row: {
          embedding: string | null
          end_sec: number
          id: string
          position: number
          slug: string
          start_sec: number
          title: string
          tutorial_id: string
        }
        Insert: {
          embedding?: string | null
          end_sec: number
          id?: string
          position: number
          slug: string
          start_sec: number
          title: string
          tutorial_id: string
        }
        Update: {
          embedding?: string | null
          end_sec?: number
          id?: string
          position?: number
          slug?: string
          start_sec?: number
          title?: string
          tutorial_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tutorial_chapters_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorials"
            referencedColumns: ["id"]
          },
        ]
      }
      tutorial_qna_logs: {
        Row: {
          answer: string
          context_chunk: string | null
          created_at: string
          helpful: boolean | null
          id: string
          model_used: string | null
          question: string
          timestamp_sec: number
          tokens_in: number | null
          tokens_out: number | null
          tutorial_id: string
          user_profile_id: string
        }
        Insert: {
          answer: string
          context_chunk?: string | null
          created_at?: string
          helpful?: boolean | null
          id?: string
          model_used?: string | null
          question: string
          timestamp_sec: number
          tokens_in?: number | null
          tokens_out?: number | null
          tutorial_id: string
          user_profile_id: string
        }
        Update: {
          answer?: string
          context_chunk?: string | null
          created_at?: string
          helpful?: boolean | null
          id?: string
          model_used?: string | null
          question?: string
          timestamp_sec?: number
          tokens_in?: number | null
          tokens_out?: number | null
          tutorial_id?: string
          user_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tutorial_qna_logs_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tutorial_qna_logs_user_profile_id_fkey"
            columns: ["user_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tutorial_views: {
        Row: {
          completed_at: string | null
          id: string
          last_position_sec: number
          last_watched_at: string
          max_pct_watched: number
          source: string
          tutorial_id: string
          user_profile_id: string
        }
        Insert: {
          completed_at?: string | null
          id?: string
          last_position_sec?: number
          last_watched_at?: string
          max_pct_watched?: number
          source: string
          tutorial_id: string
          user_profile_id: string
        }
        Update: {
          completed_at?: string | null
          id?: string
          last_position_sec?: number
          last_watched_at?: string
          max_pct_watched?: number
          source?: string
          tutorial_id?: string
          user_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tutorial_views_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tutorial_views_user_profile_id_fkey"
            columns: ["user_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tutorials: {
        Row: {
          archived_at: string | null
          audience: string
          bunny_thumbnail_url: string | null
          bunny_video_id: string | null
          completion_count: number
          created_at: string
          description: string | null
          doctor_id: string | null
          duration_sec: number
          embedding: string | null
          id: string
          is_essential: boolean
          keywords: string[]
          kind: string
          published_at: string | null
          qna_enabled: boolean
          required_tier: string
          route_match: string[]
          slug: string
          thumbnail_path: string | null
          title: string
          transcript_lang: string | null
          transcript_text: string | null
          transcript_vtt: string | null
          updated_at: string
          video_mime: string | null
          video_path: string | null
          video_size_bytes: number | null
          view_count: number
        }
        Insert: {
          archived_at?: string | null
          audience: string
          bunny_thumbnail_url?: string | null
          bunny_video_id?: string | null
          completion_count?: number
          created_at?: string
          description?: string | null
          doctor_id?: string | null
          duration_sec: number
          embedding?: string | null
          id?: string
          is_essential?: boolean
          keywords?: string[]
          kind: string
          published_at?: string | null
          qna_enabled?: boolean
          required_tier?: string
          route_match?: string[]
          slug: string
          thumbnail_path?: string | null
          title: string
          transcript_lang?: string | null
          transcript_text?: string | null
          transcript_vtt?: string | null
          updated_at?: string
          video_mime?: string | null
          video_path?: string | null
          video_size_bytes?: number | null
          view_count?: number
        }
        Update: {
          archived_at?: string | null
          audience?: string
          bunny_thumbnail_url?: string | null
          bunny_video_id?: string | null
          completion_count?: number
          created_at?: string
          description?: string | null
          doctor_id?: string | null
          duration_sec?: number
          embedding?: string | null
          id?: string
          is_essential?: boolean
          keywords?: string[]
          kind?: string
          published_at?: string | null
          qna_enabled?: boolean
          required_tier?: string
          route_match?: string[]
          slug?: string
          thumbnail_path?: string | null
          title?: string
          transcript_lang?: string | null
          transcript_text?: string | null
          transcript_vtt?: string | null
          updated_at?: string
          video_mime?: string | null
          video_path?: string | null
          video_size_bytes?: number | null
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "tutorials_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "tutorials_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tutorials_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      user_achievements: {
        Row: {
          achievement_id: string
          id: string
          patient_id: string | null
          profile_id: string | null
          shared: boolean
          unlocked_at: string
        }
        Insert: {
          achievement_id: string
          id?: string
          patient_id?: string | null
          profile_id?: string | null
          shared?: boolean
          unlocked_at?: string
        }
        Update: {
          achievement_id?: string
          id?: string
          patient_id?: string | null
          profile_id?: string | null
          shared?: boolean
          unlocked_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_achievements_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_achievements_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_challenges: {
        Row: {
          challenge_id: string
          completed_at: string | null
          id: string
          joined_at: string
          patient_id: string
          period_key: string
        }
        Insert: {
          challenge_id: string
          completed_at?: string | null
          id?: string
          joined_at?: string
          patient_id: string
          period_key: string
        }
        Update: {
          challenge_id?: string
          completed_at?: string | null
          id?: string
          joined_at?: string
          patient_id?: string
          period_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_challenges_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_challenges_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      user_trophies: {
        Row: {
          patient_id: string
          trophy_id: string
          unlocked_at: string
        }
        Insert: {
          patient_id: string
          trophy_id: string
          unlocked_at?: string
        }
        Update: {
          patient_id?: string
          trophy_id?: string
          unlocked_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_trophies_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_trophies_trophy_id_fkey"
            columns: ["trophy_id"]
            isOneToOne: false
            referencedRelation: "trophies"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_audit_log: {
        Row: {
          charge_id: string | null
          event: string
          external_id: string | null
          id: number
          payload_hash: string | null
          provider: string
          received_at: string
          response_summary: string | null
          signature_ok: boolean
          status_code: number | null
        }
        Insert: {
          charge_id?: string | null
          event: string
          external_id?: string | null
          id?: number
          payload_hash?: string | null
          provider: string
          received_at?: string
          response_summary?: string | null
          signature_ok?: boolean
          status_code?: number | null
        }
        Update: {
          charge_id?: string | null
          event?: string
          external_id?: string | null
          id?: number
          payload_hash?: string | null
          provider?: string
          received_at?: string
          response_summary?: string | null
          signature_ok?: boolean
          status_code?: number | null
        }
        Relationships: []
      }
      webhook_deliveries: {
        Row: {
          attempt: number
          created_at: string
          error: string | null
          event: string
          http_status: number | null
          id: string
          payload: Json
          status: string
          subscription_id: string
        }
        Insert: {
          attempt?: number
          created_at?: string
          error?: string | null
          event: string
          http_status?: number | null
          id?: string
          payload: Json
          status: string
          subscription_id: string
        }
        Update: {
          attempt?: number
          created_at?: string
          error?: string | null
          event?: string
          http_status?: number | null
          id?: string
          payload?: Json
          status?: string
          subscription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_deliveries_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "webhook_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_events: {
        Row: {
          error: string | null
          event_id: string
          event_type: string
          id: string
          patient_id: string | null
          payload: Json
          processed_at: string | null
          provider: string
          received_at: string
          status: string
          user_id: string | null
        }
        Insert: {
          error?: string | null
          event_id: string
          event_type: string
          id?: string
          patient_id?: string | null
          payload: Json
          processed_at?: string | null
          provider: string
          received_at?: string
          status: string
          user_id?: string | null
        }
        Update: {
          error?: string | null
          event_id?: string
          event_type?: string
          id?: string
          patient_id?: string | null
          payload?: Json
          processed_at?: string | null
          provider?: string
          received_at?: string
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "webhook_events_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_subscriptions: {
        Row: {
          active: boolean
          created_at: string
          doctor_id: string
          events: string[]
          id: string
          last_delivery_at: string | null
          last_delivery_status: string | null
          secret: string
          url: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          doctor_id: string
          events?: string[]
          id?: string
          last_delivery_at?: string | null
          last_delivery_status?: string | null
          secret: string
          url: string
        }
        Update: {
          active?: boolean
          created_at?: string
          doctor_id?: string
          events?: string[]
          id?: string
          last_delivery_at?: string | null
          last_delivery_status?: string | null
          secret?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_subscriptions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_specialty_percentile"
            referencedColumns: ["doctor_id"]
          },
          {
            foreignKeyName: "webhook_subscriptions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webhook_subscriptions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_marketplace"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          profile_id: string
          workout_completion_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          profile_id: string
          workout_completion_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          profile_id?: string
          workout_completion_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_comments_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_comments_workout_completion_id_fkey"
            columns: ["workout_completion_id"]
            isOneToOne: false
            referencedRelation: "workout_completions"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_completions: {
        Row: {
          completed_at: string | null
          date: string | null
          duration_min: number | null
          hr_avg_bpm: number | null
          hr_max_bpm: number | null
          id: string
          imported_from_wearable: string | null
          logs_json: Json | null
          notes: string | null
          patient_id: string
          photo_url: string | null
          plan_id: string | null
          started_at: string | null
          title: string | null
          z4_minutes: number | null
        }
        Insert: {
          completed_at?: string | null
          date?: string | null
          duration_min?: number | null
          hr_avg_bpm?: number | null
          hr_max_bpm?: number | null
          id?: string
          imported_from_wearable?: string | null
          logs_json?: Json | null
          notes?: string | null
          patient_id: string
          photo_url?: string | null
          plan_id?: string | null
          started_at?: string | null
          title?: string | null
          z4_minutes?: number | null
        }
        Update: {
          completed_at?: string | null
          date?: string | null
          duration_min?: number | null
          hr_avg_bpm?: number | null
          hr_max_bpm?: number | null
          id?: string
          imported_from_wearable?: string | null
          logs_json?: Json | null
          notes?: string | null
          patient_id?: string
          photo_url?: string | null
          plan_id?: string | null
          started_at?: string | null
          title?: string | null
          z4_minutes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "workout_completions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_completions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "workout_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_likes: {
        Row: {
          created_at: string
          profile_id: string
          workout_completion_id: string
        }
        Insert: {
          created_at?: string
          profile_id: string
          workout_completion_id: string
        }
        Update: {
          created_at?: string
          profile_id?: string
          workout_completion_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_likes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_likes_workout_completion_id_fkey"
            columns: ["workout_completion_id"]
            isOneToOne: false
            referencedRelation: "workout_completions"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_plan_exercises: {
        Row: {
          id: string
          library_id: string | null
          name: string
          notes: string | null
          plan_id: string
          reps: string | null
          rest_seconds: number | null
          sets: number | null
          sort_order: number
        }
        Insert: {
          id?: string
          library_id?: string | null
          name: string
          notes?: string | null
          plan_id: string
          reps?: string | null
          rest_seconds?: number | null
          sets?: number | null
          sort_order?: number
        }
        Update: {
          id?: string
          library_id?: string | null
          name?: string
          notes?: string | null
          plan_id?: string
          reps?: string | null
          rest_seconds?: number | null
          sets?: number | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "workout_plan_exercises_library_id_fkey"
            columns: ["library_id"]
            isOneToOne: false
            referencedRelation: "exercise_library"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_plan_exercises_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "workout_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_plans: {
        Row: {
          created_at: string | null
          created_by: string | null
          day_of_week: string | null
          description: string | null
          id: string
          patient_id: string
          source: string
          title: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          day_of_week?: string | null
          description?: string | null
          id?: string
          patient_id: string
          source?: string
          title: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          day_of_week?: string | null
          description?: string | null
          id?: string
          patient_id?: string
          source?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_plans_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_plans_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      content_interaction_counts: {
        Row: {
          content_id: string | null
          kind: string | null
          n: number | null
        }
        Relationships: [
          {
            foreignKeyName: "content_interactions_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
        ]
      }
      content_utility_counts: {
        Row: {
          content_id: string | null
          n: number | null
          response: string | null
        }
        Relationships: [
          {
            foreignKeyName: "content_utility_responses_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_specialty_percentile: {
        Row: {
          avg_stars: number | null
          bayesian_score: number | null
          doctor_id: string | null
          doctors_in_specialty: number | null
          review_count: number | null
          specialty: string | null
          specialty_avg_stars: number | null
          top_percent: number | null
        }
        Relationships: []
      }
      doctors_marketplace: {
        Row: {
          crn: string | null
          id: string | null
          profile_avatar_url: string | null
          profile_name: string | null
          public_city: string | null
          public_consultation_mode: string | null
          public_slug: string | null
          settings_bio: string | null
          settings_cover_image_url: string | null
          settings_formation: string | null
          settings_instagram_handle: string | null
          settings_photo_url: string | null
          settings_price_primeira_consulta: number | null
          settings_price_reagendamento: number | null
          settings_price_retorno: number | null
          settings_tagline: string | null
          settings_years_experience: number | null
          specialty: string | null
          tags: Json | null
          tier_priority: number | null
          trust_tier: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      _get_doctor_id_for_current_user: { Args: never; Returns: string }
      _profile_is_listed_in_marketplace: {
        Args: { p_profile_id: string }
        Returns: boolean
      }
      apex_chat_usage_increment: {
        Args: { p_date: string; p_doctor_id: string }
        Returns: number
      }
      build_food_verification_links: {
        Args: { p_barcode?: string; p_brand?: string; p_name: string }
        Returns: Json
      }
      claim_patient_invitation: {
        Args: { p_token_hash: string; p_user_id: string }
        Returns: Json
      }
      compute_level_from_xp: { Args: { p_xp: number }; Returns: number }
      consume_api_rate_limit: {
        Args: {
          p_fingerprint_hash: string
          p_limit: number
          p_scope: string
          p_window_seconds: number
        }
        Returns: {
          allowed: boolean
          remaining: number
          retry_after_seconds: number
        }[]
      }
      count_doctor_drafts_today: {
        Args: { p_doctor_id: string }
        Returns: number
      }
      evaluate_volume_trophies: {
        Args: { p_patient_id: string }
        Returns: undefined
      }
      food_audit_pending_count: { Args: never; Returns: number }
      get_my_doctor_id: { Args: never; Returns: string }
      get_my_patient_id: { Args: never; Returns: string }
      get_my_role: { Args: never; Returns: string }
      increment_food_log_usage: {
        Args: { p_date: string; p_patient_id: string }
        Returns: number
      }
      is_apex_admin: { Args: never; Returns: boolean }
      is_gym_staff: {
        Args: { p_gym_id: string; p_required_role?: string }
        Returns: boolean
      }
      list_my_sessions: {
        Args: never
        Returns: {
          created_at: string
          id: string
          ip: unknown
          is_current: boolean
          user_agent: string
        }[]
      }
      match_apex_knowledge: {
        Args: {
          match_limit?: number
          match_threshold?: number
          query_embedding: string
        }
        Returns: {
          category: string
          content: string
          id: string
          level: string
          similarity: number
          slug: string
          sources: string[]
          tags: string[]
          title: string
        }[]
      }
      record_signup_attempt: {
        Args: {
          p_ip_hash: string
          p_outcome: string
          p_window_minutes?: number
        }
        Returns: number
      }
      refresh_doctor_specialty_percentile: { Args: never; Returns: undefined }
      revoke_other_sessions: { Args: never; Returns: number }
      revoke_session: { Args: { target_session_id: string }; Returns: boolean }
      save_food_log_with_items: {
        Args: {
          p_confidence: string
          p_date: string
          p_items: Json
          p_meal_slot: string
          p_notes: string
          p_patient_id: string
          p_photo_path: string
          p_source: string
          p_total_carb_g: number
          p_total_fat_g: number
          p_total_kcal: number
          p_total_protein_g: number
        }
        Returns: {
          date: string
          id: string
        }[]
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      specialty_allows_plan_type: {
        Args: { p_plan_type: string; p_specialty: string }
        Returns: boolean
      }
      taco_reference_search: {
        Args: { p_limit?: number; p_query: string }
        Returns: {
          carbs_g_per_100g: number
          category: string
          fat_g_per_100g: number
          fiber_g_per_100g: number
          kcal_per_100g: number
          name_normalized: string
          name_pt: string
          protein_g_per_100g: number
          sodium_mg_per_100g: number
          taco_id: string
        }[]
      }
      unaccent: { Args: { "": string }; Returns: string }
      validate_cpf: { Args: { input: string }; Returns: boolean }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
