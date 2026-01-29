-- Create the checkins table
create table public.checkins (
  id uuid default gen_random_uuid() primary key,
  user_name text not null,
  image_url text not null,
  note text,
  session text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS)
alter table public.checkins enable row level security;

-- Create a policy that allows anyone to view checkins (public feed)
create policy "Public checkins are viewable by everyone"
  on public.checkins for select
  using ( true );

-- Create a policy that allows anyone to insert checkins (public upload)
create policy "Anyone can insert checkins"
  on public.checkins for insert
  with check ( true );

-- Enable Realtime for checkins table
alter publication supabase_realtime add table public.checkins;

-- Create Storage Bucket for images
insert into storage.buckets (id, name, public) 
values ('checkin-images', 'checkin-images', true);

-- Allow public access to storage
create policy "Public Access"
  on storage.objects for select
  using ( bucket_id = 'checkin-images' );

create policy "Public Upload"
  on storage.objects for insert
  with check ( bucket_id = 'checkin-images' );
