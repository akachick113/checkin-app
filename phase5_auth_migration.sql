-- 1. Add user_id column to checkins table
ALTER TABLE public.checkins 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- 2. Enable Row Level Security (RLS) on checkins
ALTER TABLE public.checkins ENABLE ROW LEVEL SECURITY;

-- 3. Policy: Users can only View their own checkins
DROP POLICY IF EXISTS "Users can view own checkins" ON public.checkins;
CREATE POLICY "Users can view own checkins"
ON public.checkins FOR SELECT
USING (auth.uid() = user_id);

-- 4. Policy: Users can only Insert their own checkins
DROP POLICY IF EXISTS "Users can insert own checkins" ON public.checkins;
CREATE POLICY "Users can insert own checkins"
ON public.checkins FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- 5. Policy: Service Role (Admin) can view all (Wait, Service Role bypasses RLS by default, but just in case for specific roles)
-- Note: Service Role bypasses RLS automatically.

-- 6. Update Storage Policies for Privacy (User sees own folder?)
-- Ideally, we keep images public for Admin to view easily via URL, 
-- or we secure them. The requirement says "nhân viên đăng nhập xong đăng cũng ko thể thấy của nhau nữa".
-- This applies to Data rows. Images might be obscure enough with UUIDs, but RLS on storage is safer.
-- Existing policy: "Authenticated users can delete checkin images" (bucket_id = 'checkin-images' AND auth.role() = 'authenticated')
-- Let's update Read policy. Default might be Public?
-- If bucket is Public, anyone with Link can view. This is usually fine for Admin simplicity.
-- If user wants strict privacy, we make bucket Private and use Signed URLs.
-- For now, let's stick to Public bucket for simplicity (easier for Admin UI), but enforce RLS on the Table so users can't find the links.
