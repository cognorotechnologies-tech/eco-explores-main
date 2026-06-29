create extension if not exists "pgcrypto";

create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid,
  name text not null,
  email text unique not null,
  role text not null default 'employee' check (role in ('owner', 'employee')),
  is_active boolean default true,
  show_all_requests boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.media_library (
  id uuid primary key default gen_random_uuid(),
  filename text not null,
  original_name text,
  url text not null,
  storage_path text,
  source_type text default 'upload' check (source_type in ('upload', 'url')),
  alt_text text,
  caption text,
  width integer,
  height integer,
  size_bytes integer,
  section_tag text,
  package_id uuid,
  destination text,
  is_active boolean default true,
  sort_order integer default 0,
  uploaded_by uuid references public.admin_users(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.tour_packages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  destination text not null,
  category text not null,
  duration_days integer not null,
  price_from integer not null,
  price_per text default 'person',
  tagline text,
  description text,
  itinerary_json jsonb,
  inclusions text[],
  exclusions text[],
  highlights text[],
  hero_image_id uuid references public.media_library(id),
  images_json jsonb,
  difficulty text,
  best_season text,
  group_size_min integer default 1,
  group_size_max integer default 20,
  is_active boolean default true,
  is_featured boolean default false,
  is_seasonal_promo boolean default false,
  promo_label text,
  sort_order integer default 0,
  seo_title text,
  seo_description text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.media_library
  add constraint media_library_package_id_fkey
  foreign key (package_id) references public.tour_packages(id) on delete set null;

create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  value text,
  type text default 'text',
  section text,
  label text,
  description text,
  updated_at timestamptz default now()
);

create table if not exists public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  whatsapp text,
  email text,
  city text,
  destination text not null,
  package_id uuid references public.tour_packages(id),
  travel_month text not null,
  travel_year integer,
  duration_preference text,
  group_size integer not null,
  group_type text,
  hotel_category text,
  meal_preference text,
  transport_from text,
  transport_type text,
  special_requirements text,
  budget_range text,
  source text default 'website',
  utm_source text,
  utm_campaign text,
  status text default 'new' check (status in ('new', 'contacted', 'quoted', 'confirmed', 'cancelled')),
  assigned_to uuid references public.admin_users(id),
  priority text default 'normal',
  internal_notes text,
  whatsapp_sent boolean default false,
  follow_up_date date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text unique not null,
  email text,
  profession text,
  city text,
  state text,
  source text,
  tags text[] default '{}',
  has_booked boolean default false,
  last_contacted timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.consultation_bookings (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  email text,
  preferred_time timestamptz,
  dream_trip text,
  status text default 'requested',
  calcom_booking_id text,
  created_at timestamptz default now()
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author text not null,
  city text,
  rating integer default 5,
  text text not null,
  package_id uuid references public.tour_packages(id),
  destination text,
  photo_url text,
  is_featured boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  category text,
  excerpt text,
  body text,
  cover_image_id uuid references public.media_library(id),
  read_time text,
  published_at date,
  is_published boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.admin_users(id),
  entity_type text not null,
  entity_id uuid,
  action text not null,
  metadata jsonb default '{}',
  created_at timestamptz default now()
);

insert into public.site_settings (key, value, type, section, label)
values
  ('hero_headline', 'The Mountains Are Calling. Will You Answer?', 'text', 'hero', 'Hero Headline'),
  ('hero_subheadline', 'Handcrafted tours across Himachal, Uttarakhand and Leh Ladakh, led by people who live here.', 'text', 'hero', 'Hero Sub-headline'),
  ('hero_image_id', '', 'image_id', 'hero', 'Hero Background Image'),
  ('urgency_enabled', 'true', 'boolean', 'urgency', 'Show Urgency Banner'),
  ('urgency_headline', 'Rohtang is Open. Pangong is Crystal Blue. You''re Still at Your Desk.', 'text', 'urgency', 'Urgency Headline'),
  ('urgency_subtext', 'Book any June-August package and get a free EcoExplores travel kit.', 'text', 'urgency', 'Urgency Sub-text'),
  ('urgency_cta_text', 'Claim Offer - WhatsApp Now', 'text', 'urgency', 'Urgency CTA Text'),
  ('urgency_deadline', '2026-08-31', 'text', 'urgency', 'Offer Deadline'),
  ('himachal_hero_image_id', '', 'image_id', 'destinations', 'Himachal Hero Image'),
  ('uttarakhand_hero_image_id', '', 'image_id', 'destinations', 'Uttarakhand Hero Image'),
  ('ladakh_hero_image_id', '', 'image_id', 'destinations', 'Ladakh Hero Image'),
  ('expert_name', 'Priyanka Luthra', 'text', 'team', 'Expert Name'),
  ('expert_title', 'Himalayan Travel Expert - 12 Years Experience', 'text', 'team', 'Expert Title'),
  ('expert_photo_id', '', 'image_id', 'team', 'Expert Photo'),
  ('contact_phone', '+91 93176 23773', 'text', 'contact', 'Phone Number'),
  ('contact_email', 'info@ecoexplores.com', 'text', 'contact', 'Email Address'),
  ('contact_address', 'Golden-I, Greater Noida West, UP', 'text', 'contact', 'Office Address'),
  ('contact_whatsapp', '+919317623773', 'text', 'contact', 'WhatsApp Number'),
  ('footer_tagline', 'Leave only footprints. Take only memories.', 'text', 'footer', 'Footer Tagline')
on conflict (key) do nothing;

alter table public.admin_users enable row level security;
alter table public.media_library enable row level security;
alter table public.tour_packages enable row level security;
alter table public.site_settings enable row level security;
alter table public.quote_requests enable row level security;
alter table public.contacts enable row level security;
alter table public.consultation_bookings enable row level security;
alter table public.testimonials enable row level security;
alter table public.blog_posts enable row level security;
alter table public.activity_logs enable row level security;

grant usage on schema public to anon, authenticated, service_role;
grant select on public.media_library, public.tour_packages, public.site_settings, public.testimonials, public.blog_posts to anon;
grant select, insert on public.quote_requests to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;

create policy "Public can read active media"
on public.media_library for select
to anon, authenticated
using (is_active = true);

create policy "Public can read active packages"
on public.tour_packages for select
to anon, authenticated
using (is_active = true);

create policy "Public can read settings"
on public.site_settings for select
to anon, authenticated
using (true);

create policy "Public can create quote requests"
on public.quote_requests for insert
to anon, authenticated
with check (true);

create policy "Authenticated users can read and manage quotes"
on public.quote_requests for all
to authenticated
using (true)
with check (true);

create policy "Authenticated users can manage admin data"
on public.admin_users for all
to authenticated
using (true)
with check (true);

create policy "Authenticated users can manage media"
on public.media_library for all
to authenticated
using (true)
with check (true);

create policy "Authenticated users can manage packages"
on public.tour_packages for all
to authenticated
using (true)
with check (true);

create policy "Authenticated users can manage settings"
on public.site_settings for all
to authenticated
using (true)
with check (true);

create policy "Authenticated users can manage contacts"
on public.contacts for all
to authenticated
using (true)
with check (true);

create policy "Authenticated users can manage consultations"
on public.consultation_bookings for all
to authenticated
using (true)
with check (true);

create policy "Public can read featured testimonials"
on public.testimonials for select
to anon, authenticated
using (is_featured = true);

create policy "Authenticated users can manage testimonials"
on public.testimonials for all
to authenticated
using (true)
with check (true);

create policy "Public can read published blog posts"
on public.blog_posts for select
to anon, authenticated
using (is_published = true);

create policy "Authenticated users can manage blog posts"
on public.blog_posts for all
to authenticated
using (true)
with check (true);

create policy "Authenticated users can read activity logs"
on public.activity_logs for select
to authenticated
using (true);

insert into storage.buckets (id, name, public)
values ('ecoexplores-media', 'ecoexplores-media', true)
on conflict (id) do nothing;

create policy "Public can view media"
on storage.objects for select
to public
using (bucket_id = 'ecoexplores-media');

create policy "Authenticated admins can upload media"
on storage.objects for insert
to authenticated
with check (bucket_id = 'ecoexplores-media');

create policy "Authenticated admins can update media"
on storage.objects for update
to authenticated
using (bucket_id = 'ecoexplores-media');

create policy "Authenticated admins can delete media"
on storage.objects for delete
to authenticated
using (bucket_id = 'ecoexplores-media');
