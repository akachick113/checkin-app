-- 1. Thêm cột phân loại (Vào/Ra)
alter table public.checkins 
add column if not exists type text default 'checkin';

-- 2. Hàm dọn dẹp dữ liệu (Giữ lại N ngày)
create or replace function delete_old_checkins(days_to_keep int)
returns void
language plpgsql
security definer
as $$
begin
  -- Xóa dữ liệu cũ
  delete from public.checkins
  where created_at < (now() - (days_to_keep || ' days')::interval);
end;
$$;
