-- Allow deletion of records (for Admin)
create policy "Anyone can delete checkins"
  on public.checkins for delete
  using ( true );

-- Allow deletion of images
create policy "Anyone can delete images"
  on storage.objects for delete
  using ( bucket_id = 'checkin-images' );
