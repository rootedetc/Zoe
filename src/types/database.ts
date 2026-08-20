export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          name: string
          email: string
          avatar_url: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          email: string
          avatar_url?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          email?: string
          avatar_url?: string | null
          created_at?: string
        }
      }
      categories: {
        Row: {
          id: string
          name: string
          type: string
          icon: string | null
          color: string | null
          user_id: string | null
        }
        Insert: {
          id?: string
          name: string
          type: string
          icon?: string | null
          color?: string | null
          user_id?: string | null
        }
        Update: {
          id?: string
          name?: string
          type?: string
          icon?: string | null
          color?: string | null
          user_id?: string | null
        }
      }
      finance_transactions: {
        Row: {
          id: string
          user_id: string
          category_id: string | null
          amount: number
          type: string
          shared_flag: boolean
          paid_by: string | null
          split_config: Json | null
          date: string
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          category_id?: string | null
          amount: number
          type: string
          shared_flag?: boolean
          paid_by?: string | null
          split_config?: Json | null
          date: string
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          category_id?: string | null
          amount?: number
          type?: string
          shared_flag?: boolean
          paid_by?: string | null
          split_config?: Json | null
          date?: string
          notes?: string | null
          created_at?: string
        }
      }
      finance_investments: {
        Row: {
          id: string
          user_id: string
          type: string
          ticker: string | null
          shares: number | null
          avg_cost: number | null
          current_value: number | null
          shared_flag: boolean
          split_config: Json | null
          date: string
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: string
          ticker?: string | null
          shares?: number | null
          avg_cost?: number | null
          current_value?: number | null
          shared_flag?: boolean
          split_config?: Json | null
          date: string
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          type?: string
          ticker?: string | null
          shares?: number | null
          avg_cost?: number | null
          current_value?: number | null
          shared_flag?: boolean
          split_config?: Json | null
          date?: string
          notes?: string | null
          created_at?: string
        }
      }
      finance_bills: {
        Row: {
          id: string
          user_id: string
          name: string
          amount: number
          frequency: string
          next_due: string
          shared_flag: boolean
          split_config: Json | null
          category_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          amount: number
          frequency: string
          next_due: string
          shared_flag?: boolean
          split_config?: Json | null
          category_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          amount?: number
          frequency?: string
          next_due?: string
          shared_flag?: boolean
          split_config?: Json | null
          category_id?: string | null
          created_at?: string
        }
      }
      calendar_events: {
        Row: {
          id: string
          user_id: string
          title: string
          description: string | null
          start: string
          end: string | null
          recurring_rule: string | null
          shared_flag: boolean
          reminder_minutes: number[] | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          description?: string | null
          start: string
          end?: string | null
          recurring_rule?: string | null
          shared_flag?: boolean
          reminder_minutes?: number[] | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          description?: string | null
          start?: string
          end?: string | null
          recurring_rule?: string | null
          shared_flag?: boolean
          reminder_minutes?: number[] | null
          created_at?: string
        }
      }
      goals: {
        Row: {
          id: string
          user_id: string
          title: string
          description: string | null
          target: number
          current: number
          deadline: string | null
          shared_flag: boolean
          status: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          description?: string | null
          target: number
          current?: number
          deadline?: string | null
          shared_flag?: boolean
          status?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          description?: string | null
          target?: number
          current?: number
          deadline?: string | null
          shared_flag?: boolean
          status?: string
          created_at?: string
        }
      }
      goal_milestones: {
        Row: {
          id: string
          goal_id: string
          title: string
          target: number
          achieved_at: string | null
        }
        Insert: {
          id?: string
          goal_id: string
          title: string
          target: number
          achieved_at?: string | null
        }
        Update: {
          id?: string
          goal_id?: string
          title?: string
          target?: number
          achieved_at?: string | null
        }
      }
      fitness_entries: {
        Row: {
          id: string
          user_id: string
          type: string
          value: number
          unit: string | null
          notes: string | null
          date: string
          shared_flag: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: string
          value: number
          unit?: string | null
          notes?: string | null
          date: string
          shared_flag?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          type?: string
          value?: number
          unit?: string | null
          notes?: string | null
          date?: string
          shared_flag?: boolean
          created_at?: string
        }
      }
      workout_logs: {
        Row: {
          id: string
          user_id: string
          date: string
          duration_minutes: number | null
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          date: string
          duration_minutes?: number | null
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          date?: string
          duration_minutes?: number | null
          notes?: string | null
          created_at?: string
        }
      }
      workout_plans: {
        Row: {
          id: string
          user_id: string
          planned_date: string
          title: string
          notes: string | null
          status: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          planned_date: string
          title?: string
          notes?: string | null
          status?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          planned_date?: string
          title?: string
          notes?: string | null
          status?: string
          created_at?: string
        }
      }
      ai_insights: {
        Row: {
          id: string
          user_id: string
          module: string
          insight_type: string
          data: Json
          generated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          module: string
          insight_type: string
          data: Json
          generated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          module?: string
          insight_type?: string
          data?: Json
          generated_at?: string
        }
      }
    }
    Views: {}
    Functions: {}
    Enums: {}
  }
}
