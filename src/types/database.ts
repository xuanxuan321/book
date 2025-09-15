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
          email: string
          name: string
          subscription_tier: 'free' | 'pro' | 'enterprise'
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          name: string
          subscription_tier?: 'free' | 'pro' | 'enterprise'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          name?: string
          subscription_tier?: 'free' | 'pro' | 'enterprise'
          created_at?: string
          updated_at?: string
        }
      }
      templates: {
        Row: {
          id: string
          user_id: string
          name: string
          description: string | null
          file_path: string
          file_type: 'markdown' | 'html' | 'docx' | 'pdf'
          file_size: number
          structure_analysis: Json | null
          style_profile: Json | null
          processing_status: 'pending' | 'processing' | 'completed' | 'failed'
          error_message: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          description?: string | null
          file_path: string
          file_type: 'markdown' | 'html' | 'docx' | 'pdf'
          file_size: number
          structure_analysis?: Json | null
          style_profile?: Json | null
          processing_status?: 'pending' | 'processing' | 'completed' | 'failed'
          error_message?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          description?: string | null
          file_path?: string
          file_type?: 'markdown' | 'html' | 'docx' | 'pdf'
          file_size?: number
          structure_analysis?: Json | null
          style_profile?: Json | null
          processing_status?: 'pending' | 'processing' | 'completed' | 'failed'
          error_message?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      knowledge_bases: {
        Row: {
          id: string
          user_id: string
          name: string
          description: string | null
          type: 'file_collection' | 'database_connection' | 'api_endpoint'
          configuration: Json
          content_index: Json | null
          total_documents: number
          total_size: number
          indexing_status: 'pending' | 'indexing' | 'completed' | 'failed'
          last_indexed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          description?: string | null
          type: 'file_collection' | 'database_connection' | 'api_endpoint'
          configuration: Json
          content_index?: Json | null
          total_documents?: number
          total_size?: number
          indexing_status?: 'pending' | 'indexing' | 'completed' | 'failed'
          last_indexed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          description?: string | null
          type?: 'file_collection' | 'database_connection' | 'api_endpoint'
          configuration?: Json
          content_index?: Json | null
          total_documents?: number
          total_size?: number
          indexing_status?: 'pending' | 'indexing' | 'completed' | 'failed'
          last_indexed_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      knowledge_base_documents: {
        Row: {
          id: string
          knowledge_base_id: string
          file_path: string
          file_name: string
          file_type: string
          file_size: number
          content_summary: string | null
          content_topics: string[] | null
          processing_status: 'pending' | 'processing' | 'completed' | 'failed'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          knowledge_base_id: string
          file_path: string
          file_name: string
          file_type: string
          file_size: number
          content_summary?: string | null
          content_topics?: string[] | null
          processing_status?: 'pending' | 'processing' | 'completed' | 'failed'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          knowledge_base_id?: string
          file_path?: string
          file_name?: string
          file_type?: string
          file_size?: number
          content_summary?: string | null
          content_topics?: string[] | null
          processing_status?: 'pending' | 'processing' | 'completed' | 'failed'
          created_at?: string
          updated_at?: string
        }
      }
      generated_reports: {
        Row: {
          id: string
          user_id: string
          template_id: string
          name: string
          description: string | null
          content: Json
          generation_parameters: Json
          quality_score: number
          review_status: 'draft' | 'under_review' | 'approved' | 'published'
          file_path: string | null
          created_at: string
          updated_at: string
          approved_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          template_id: string
          name: string
          description?: string | null
          content: Json
          generation_parameters: Json
          quality_score: number
          review_status?: 'draft' | 'under_review' | 'approved' | 'published'
          file_path?: string | null
          created_at?: string
          updated_at?: string
          approved_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          template_id?: string
          name?: string
          description?: string | null
          content?: Json
          generation_parameters?: Json
          quality_score?: number
          review_status?: 'draft' | 'under_review' | 'approved' | 'published'
          file_path?: string | null
          created_at?: string
          updated_at?: string
          approved_at?: string | null
        }
      }
      report_sections: {
        Row: {
          id: string
          report_id: string
          section_key: string
          title: string
          content: string
          content_sources: string[]
          confidence_score: number
          user_edited: boolean
          review_notes: string | null
          order_index: number
        }
        Insert: {
          id?: string
          report_id: string
          section_key: string
          title: string
          content: string
          content_sources: string[]
          confidence_score: number
          user_edited?: boolean
          review_notes?: string | null
          order_index: number
        }
        Update: {
          id?: string
          report_id?: string
          section_key?: string
          title?: string
          content?: string
          content_sources?: string[]
          confidence_score?: number
          user_edited?: boolean
          review_notes?: string | null
          order_index?: number
        }
      }
      report_generation_jobs: {
        Row: {
          id: string
          user_id: string
          template_id: string
          knowledge_base_ids: string[]
          parameters: Json
          status: 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled'
          progress_percentage: number
          current_step: string | null
          result_report_id: string | null
          error_message: string | null
          started_at: string | null
          completed_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          template_id: string
          knowledge_base_ids: string[]
          parameters: Json
          status?: 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled'
          progress_percentage?: number
          current_step?: string | null
          result_report_id?: string | null
          error_message?: string | null
          started_at?: string | null
          completed_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          template_id?: string
          knowledge_base_ids?: string[]
          parameters?: Json
          status?: 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled'
          progress_percentage?: number
          current_step?: string | null
          result_report_id?: string | null
          error_message?: string | null
          started_at?: string | null
          completed_at?: string | null
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}