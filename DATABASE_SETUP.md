# 数据库设置指南

由于Supabase JavaScript客户端不支持执行原始DDL SQL语句，您需要通过Supabase控制台手动执行数据库schema。

## 方法1: 通过Supabase控制台 (推荐)

1. 访问您的Supabase项目控制台：https://supabase.com/dashboard/project/wtstbsihuwpirfwnoexr

2. 在左侧菜单中点击 **SQL Editor**

3. 点击 **New Query** 创建新的SQL查询

4. 将下面的SQL代码复制粘贴到编辑器中，然后点击 **Run** 执行：

```sql
-- Create tables
-- Users table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT,
  avatar_url TEXT,
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Templates table
CREATE TABLE IF NOT EXISTS public.templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  filename TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  storage_path TEXT NOT NULL,
  processing_status TEXT DEFAULT 'pending' CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
  structure_analysis JSONB,
  style_profile JSONB,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Knowledge bases table
CREATE TABLE IF NOT EXISTS public.knowledge_bases (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL CHECK (type IN ('file_collection', 'database_connection', 'api_endpoint')),
  configuration JSONB NOT NULL DEFAULT '{}',
  total_documents INTEGER DEFAULT 0,
  total_size BIGINT DEFAULT 0,
  indexing_status TEXT DEFAULT 'pending' CHECK (indexing_status IN ('pending', 'indexing', 'completed', 'failed')),
  last_indexed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Knowledge base documents table
CREATE TABLE IF NOT EXISTS public.kb_documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  knowledge_base_id UUID REFERENCES public.knowledge_bases(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  filename TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  file_type TEXT NOT NULL,
  storage_path TEXT,
  upload_status TEXT DEFAULT 'pending' CHECK (upload_status IN ('pending', 'uploading', 'completed', 'failed')),
  processing_status TEXT DEFAULT 'pending' CHECK (processing_status IN ('pending', 'queued', 'processing', 'completed', 'failed')),
  content_hash TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Generated reports table
CREATE TABLE IF NOT EXISTS public.generated_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  template_id UUID REFERENCES public.templates(id) ON DELETE CASCADE NOT NULL,
  knowledge_base_ids UUID[] NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  content TEXT,
  metadata JSONB DEFAULT '{}',
  quality_score REAL DEFAULT 0.0 CHECK (quality_score >= 0.0 AND quality_score <= 1.0),
  review_status TEXT DEFAULT 'draft' CHECK (review_status IN ('draft', 'under_review', 'approved', 'published')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Report generation jobs table
CREATE TABLE IF NOT EXISTS public.report_generation_jobs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  template_id UUID REFERENCES public.templates(id) ON DELETE CASCADE NOT NULL,
  knowledge_base_ids UUID[] NOT NULL,
  parameters JSONB DEFAULT '{}',
  status TEXT DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'failed', 'cancelled')),
  progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
  current_step TEXT,
  result_report_id UUID REFERENCES public.generated_reports(id) ON DELETE SET NULL,
  error_message TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

5. 继续执行索引创建语句：

```sql
-- Create indexes
CREATE INDEX IF NOT EXISTS idx_templates_user_id ON public.templates(user_id);
CREATE INDEX IF NOT EXISTS idx_templates_status ON public.templates(processing_status);
CREATE INDEX IF NOT EXISTS idx_knowledge_bases_user_id ON public.knowledge_bases(user_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_bases_type ON public.knowledge_bases(type);
CREATE INDEX IF NOT EXISTS idx_kb_documents_knowledge_base_id ON public.kb_documents(knowledge_base_id);
CREATE INDEX IF NOT EXISTS idx_kb_documents_user_id ON public.kb_documents(user_id);
CREATE INDEX IF NOT EXISTS idx_generated_reports_user_id ON public.generated_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_generated_reports_template_id ON public.generated_reports(template_id);
CREATE INDEX IF NOT EXISTS idx_report_jobs_user_id ON public.report_generation_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_report_jobs_status ON public.report_generation_jobs(status);
```

6. 启用行级安全(RLS)：

```sql
-- Enable Row Level Security
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_bases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kb_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generated_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_generation_jobs ENABLE ROW LEVEL SECURITY;
```

7. 创建RLS策略（用户表）：

```sql
-- RLS Policies for users table
CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);
```

8. 创建RLS策略（模板表）：

```sql
-- RLS Policies for templates table
CREATE POLICY "Users can view own templates" ON public.templates
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own templates" ON public.templates
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own templates" ON public.templates
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own templates" ON public.templates
  FOR DELETE USING (auth.uid() = user_id);
```

9. 创建RLS策略（知识库表）：

```sql
-- RLS Policies for knowledge_bases table
CREATE POLICY "Users can view own knowledge bases" ON public.knowledge_bases
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own knowledge bases" ON public.knowledge_bases
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own knowledge bases" ON public.knowledge_bases
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own knowledge bases" ON public.knowledge_bases
  FOR DELETE USING (auth.uid() = user_id);
```

10. 创建RLS策略（知识库文档表）：

```sql
-- RLS Policies for kb_documents table
CREATE POLICY "Users can view own kb documents" ON public.kb_documents
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own kb documents" ON public.kb_documents
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own kb documents" ON public.kb_documents
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own kb documents" ON public.kb_documents
  FOR DELETE USING (auth.uid() = user_id);
```

11. 创建RLS策略（报告表）：

```sql
-- RLS Policies for generated_reports table
CREATE POLICY "Users can view own reports" ON public.generated_reports
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own reports" ON public.generated_reports
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own reports" ON public.generated_reports
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own reports" ON public.generated_reports
  FOR DELETE USING (auth.uid() = user_id);
```

12. 创建RLS策略（任务表）：

```sql
-- RLS Policies for report_generation_jobs table
CREATE POLICY "Users can view own jobs" ON public.report_generation_jobs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own jobs" ON public.report_generation_jobs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own jobs" ON public.report_generation_jobs
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own jobs" ON public.report_generation_jobs
  FOR DELETE USING (auth.uid() = user_id);
```

13. 创建存储桶：

```sql
-- Create storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES 
  ('templates', 'templates', false),
  ('knowledge-bases', 'knowledge-bases', false)
ON CONFLICT (id) DO NOTHING;
```

14. 创建存储策略：

```sql
-- RLS Policies for storage
CREATE POLICY "Users can upload own templates" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'templates' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view own templates" ON storage.objects
  FOR SELECT USING (bucket_id = 'templates' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete own templates" ON storage.objects
  FOR DELETE USING (bucket_id = 'templates' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can upload own knowledge base files" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'knowledge-bases' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view own knowledge base files" ON storage.objects
  FOR SELECT USING (bucket_id = 'knowledge-bases' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete own knowledge base files" ON storage.objects
  FOR DELETE USING (bucket_id = 'knowledge-bases' AND auth.uid()::text = (storage.foldername(name))[1]);
```

15. 创建触发器和函数：

```sql
-- Create triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_templates_updated_at BEFORE UPDATE ON public.templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_knowledge_bases_updated_at BEFORE UPDATE ON public.knowledge_bases
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_kb_documents_updated_at BEFORE UPDATE ON public.kb_documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_generated_reports_updated_at BEFORE UPDATE ON public.generated_reports
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_report_generation_jobs_updated_at BEFORE UPDATE ON public.report_generation_jobs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

## 方法2: 使用完整schema文件

如果您想要一次性执行所有语句，可以直接将 `database/schema.sql` 文件的内容复制到SQL Editor中执行（跳过第5行的JWT secret设置）。

## 验证设置

执行完成后，您可以在Supabase控制台的 **Table Editor** 中查看创建的表：

- `public.users`
- `public.templates` 
- `public.knowledge_bases`
- `public.kb_documents`
- `public.generated_reports`
- `public.report_generation_jobs`

在 **Storage** 中应该能看到两个bucket：
- `templates`
- `knowledge-bases`

## 完成后

数据库设置完成后，您的应用程序应该能够正常工作，不再出现"Could not find table"的错误。