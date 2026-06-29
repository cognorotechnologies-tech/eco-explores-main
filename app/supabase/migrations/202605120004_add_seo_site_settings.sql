-- Migration: Add SEO/Maps site_settings keys
-- Task: 5.4
-- Requirements: 9.3, 9.4, 18.1 (LocalBusiness geo, opening hours, Maps embed query)

INSERT INTO public.site_settings (key, value, type, section, label)
VALUES
  ('business_latitude', '31.1048', 'text', 'seo', 'Business Latitude'),
  ('business_longitude', '77.1734', 'text', 'seo', 'Business Longitude'),
  ('business_hours_json', '[{"days":["Mo","Tu","We","Th","Fr","Sa"],"opens":"09:00","closes":"18:00"}]', 'json', 'seo', 'Business Hours (JSON)'),
  ('maps_embed_query', 'EcoExplores, Shimla, Himachal Pradesh', 'text', 'seo', 'Google Maps Embed Query')
ON CONFLICT (key) DO NOTHING;
