-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create users table (extends Supabase auth.users)
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL CHECK (char_length(name) >= 2 AND char_length(name) <= 100),
  subscription_tier TEXT NOT NULL DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro', 'enterprise')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create templates table
CREATE TABLE templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(name) >= 1 AND char_length(name) <= 200),
  description TEXT,
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('markdown', 'html', 'docx', 'pdf')),
  file_size INTEGER NOT NULL CHECK (file_size >= 0 AND file_size <= 52428800), -- 50MB max
  structure_analysis JSONB,
  style_profile JSONB,
  processing_status TEXT NOT NULL DEFAULT 'pending' CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create knowledge_bases table
CREATE TABLE knowledge_bases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(name) >= 1 AND char_length(name) <= 200),
  description TEXT,
  type TEXT NOT NULL CHECK (type IN ('file_collection', 'database_connection', 'api_endpoint')),
  configuration JSONB NOT NULL,
  content_index JSONB,
  total_documents INTEGER NOT NULL DEFAULT 0 CHECK (total_documents >= 0),
  total_size BIGINT NOT NULL DEFAULT 0 CHECK (total_size >= 0),
  indexing_status TEXT NOT NULL DEFAULT 'pending' CHECK (indexing_status IN ('pending', 'indexing', 'completed', 'failed')),
  last_indexed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create knowledge_base_documents table
CREATE TABLE knowledge_base_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  knowledge_base_id UUID NOT NULL REFERENCES knowledge_bases(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER NOT NULL CHECK (file_size >= 0),
  content_summary TEXT,
  content_topics TEXT[],
  processing_status TEXT NOT NULL DEFAULT 'pending' CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create generated_reports table
CREATE TABLE generated_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  template_id UUID NOT NULL REFERENCES templates(id) ON DELETE RESTRICT,
  name TEXT NOT NULL CHECK (char_length(name) >= 1 AND char_length(name) <= 200),
  description TEXT,
  content JSONB NOT NULL,
  generation_parameters JSONB NOT NULL,
  quality_score DECIMAL NOT NULL CHECK (quality_score >= 0 AND quality_score <= 100),
  review_status TEXT NOT NULL DEFAULT 'draft' CHECK (review_status IN ('draft', 'under_review', 'approved', 'published')),
  file_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at TIMESTAMPTZ
);

-- Create report_sections table
CREATE TABLE report_sections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_id UUID NOT NULL REFERENCES generated_reports(id) ON DELETE CASCADE,
  section_key TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  content_sources TEXT[] NOT NULL,
  confidence_score DECIMAL NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 100),
  user_edited BOOLEAN NOT NULL DEFAULT FALSE,
  review_notes TEXT,
  order_index INTEGER NOT NULL CHECK (order_index >= 0),
  UNIQUE(report_id, order_index)
);

-- Create report_generation_jobs table
CREATE TABLE report_generation_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  template_id UUID NOT NULL REFERENCES templates(id) ON DELETE RESTRICT,
  knowledge_base_ids UUID[] NOT NULL,
  parameters JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'failed', 'cancelled')),
  progress_percentage INTEGER NOT NULL DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
  current_step TEXT,
  result_report_id UUID REFERENCES generated_reports(id) ON DELETE SET NULL,
  error_message TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_templates_user_id ON templates(user_id);
CREATE INDEX idx_templates_status ON templates(processing_status);
CREATE INDEX idx_knowledge_bases_user_id ON knowledge_bases(user_id);
CREATE INDEX idx_kb_documents_kb_id ON knowledge_base_documents(knowledge_base_id);
CREATE INDEX idx_generated_reports_user_id ON generated_reports(user_id);
CREATE INDEX idx_generated_reports_template_id ON generated_reports(template_id);
CREATE INDEX idx_report_sections_report_id ON report_sections(report_id);
CREATE INDEX idx_generation_jobs_user_id ON report_generation_jobs(user_id);
CREATE INDEX idx_generation_jobs_status ON report_generation_jobs(status);

-- Create GIN indexes for JSONB search
CREATE INDEX idx_templates_structure_search ON templates USING GIN(structure_analysis);
CREATE INDEX idx_knowledge_bases_content_search ON knowledge_bases USING GIN(content_index);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add updated_at triggers
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_templates_updated_at BEFORE UPDATE ON templates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_knowledge_bases_updated_at BEFORE UPDATE ON knowledge_bases FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_kb_documents_updated_at BEFORE UPDATE ON knowledge_base_documents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_generated_reports_updated_at BEFORE UPDATE ON generated_reports FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_bases ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_base_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE generated_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_generation_jobs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view own profile" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can view own templates" ON templates FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own templates" ON templates FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own templates" ON templates FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own templates" ON templates FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own knowledge bases" ON knowledge_bases FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own knowledge bases" ON knowledge_bases FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own knowledge bases" ON knowledge_bases FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own knowledge bases" ON knowledge_bases FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own kb documents" ON knowledge_base_documents FOR SELECT 
USING (EXISTS (SELECT 1 FROM knowledge_bases WHERE knowledge_bases.id = knowledge_base_documents.knowledge_base_id AND knowledge_bases.user_id = auth.uid()));

CREATE POLICY "Users can create own kb documents" ON knowledge_base_documents FOR INSERT 
WITH CHECK (EXISTS (SELECT 1 FROM knowledge_bases WHERE knowledge_bases.id = knowledge_base_documents.knowledge_base_id AND knowledge_bases.user_id = auth.uid()));

CREATE POLICY "Users can view own reports" ON generated_reports FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own reports" ON generated_reports FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own reports" ON generated_reports FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own reports" ON generated_reports FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own report sections" ON report_sections FOR SELECT 
USING (EXISTS (SELECT 1 FROM generated_reports WHERE generated_reports.id = report_sections.report_id AND generated_reports.user_id = auth.uid()));

CREATE POLICY "Users can update own report sections" ON report_sections FOR UPDATE 
USING (EXISTS (SELECT 1 FROM generated_reports WHERE generated_reports.id = report_sections.report_id AND generated_reports.user_id = auth.uid()));

CREATE POLICY "Users can view own generation jobs" ON report_generation_jobs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own generation jobs" ON report_generation_jobs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own generation jobs" ON report_generation_jobs FOR UPDATE USING (auth.uid() = user_id);