-- Cập nhật hàm dọn dẹp để trả về số lượng bản ghi đã xóa
create or replace function delete_old_checkins(days_to_keep int)
returns int
language plpgsql
security definer
as $$
declare
  deleted_count int;
begin
  with deleted as (
    delete from public.checkins
    where created_at < (now() - (days_to_keep || ' days')::interval)
    returning *
  )
  select count(*) into deleted_count from deleted;

  return deleted_count;
end;
$$;
