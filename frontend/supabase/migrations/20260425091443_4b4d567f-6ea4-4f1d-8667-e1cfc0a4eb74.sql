
-- Files metadata table
CREATE TABLE public.files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_name TEXT NOT NULL,
  stored_name TEXT NOT NULL UNIQUE,
  size BIGINT NOT NULL,
  mime_type TEXT NOT NULL,
  password_hash TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  download_count INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_files_expires_at ON public.files(expires_at);

ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;

-- No public access. Only service role (edge functions) can touch this table.
-- Anonymous/auth users CANNOT select/insert/update/delete directly.
CREATE POLICY "No direct client access to files"
ON public.files
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- Rate limiting table (per IP)
CREATE TABLE public.rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address TEXT NOT NULL,
  action TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_rate_limits_lookup ON public.rate_limits(ip_address, action, created_at);

ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "No direct client access to rate_limits"
ON public.rate_limits
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- Private storage bucket for uploaded files
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('secure-files', 'secure-files', false, 10485760, NULL);

-- Lock down the bucket: only service role can read/write. No public/anon/auth policies.
CREATE POLICY "No client access to secure-files objects"
ON storage.objects
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- Cleanup function for expired files (called by edge function or cron)
CREATE OR REPLACE FUNCTION public.get_expired_files()
RETURNS TABLE (id UUID, stored_name TEXT)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, stored_name FROM public.files WHERE expires_at < now();
$$;
