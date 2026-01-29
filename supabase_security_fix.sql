-- ==========================================
-- SECURITY FIX: Add RLS policies for DELETE and UPDATE
-- Run this after the initial schema setup
-- ==========================================

-- 1. Add DELETE policy (only authenticated users can delete - will be restricted to admin via app logic)
CREATE POLICY "Authenticated users can delete checkins"
  ON public.checkins FOR DELETE
  USING (
    auth.role() = 'authenticated'
  );

-- 2. Add UPDATE policy (only authenticated users can update)
CREATE POLICY "Authenticated users can update checkins"
  ON public.checkins FOR UPDATE
  USING (
    auth.role() = 'authenticated'
  );

-- 3. Add DELETE policy for storage
CREATE POLICY "Authenticated users can delete checkin images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'checkin-images'
    AND auth.role() = 'authenticated'
  );

-- 4. Optional: Add audit logging table for delete operations
CREATE TABLE IF NOT EXISTS public.audit_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  action TEXT NOT NULL, -- 'DELETE', 'UPDATE', etc.
  table_name TEXT NOT NULL,
  record_id UUID NOT NULL,
  user_id UUID,
  user_email TEXT,
  details JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on audit_log
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert audit logs (for tracking)
CREATE POLICY "Anyone can insert audit logs"
  ON public.audit_log FOR INSERT
  WITH CHECK (true);

-- Only authenticated users can view audit logs
CREATE POLICY "Authenticated users can view audit logs"
  ON public.audit_log FOR SELECT
  USING (auth.role() = 'authenticated');

-- 5. Create function to log deletions
CREATE OR REPLACE FUNCTION log_checkin_deletion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.audit_log (action, table_name, record_id, user_id, user_email, details)
  VALUES (
    'DELETE',
    'checkins',
    OLD.id,
    auth.uid(),
    auth.email(),
    jsonb_build_object(
      'user_name', OLD.user_name,
      'type', OLD.type,
      'created_at', OLD.created_at,
      'image_url', OLD.image_url
    )
  );
  RETURN OLD;
END;
$$;

-- 6. Create trigger for deletion logging
DROP TRIGGER IF EXISTS checkin_deletion_log ON public.checkins;
CREATE TRIGGER checkin_deletion_log
  BEFORE DELETE ON public.checkins
  FOR EACH ROW
  EXECUTE FUNCTION log_checkin_deletion();

-- ==========================================
-- VERIFICATION QUERIES
-- ==========================================
-- Check policies
-- SELECT * FROM pg_policies WHERE tablename = 'checkins';
-- SELECT * FROM pg_policies WHERE tablename = 'objects' AND schemaname = 'storage';

-- Check audit log
-- SELECT * FROM audit_log ORDER BY created_at DESC LIMIT 10;
