-- Migration: Create newsletter_subscribers table
-- Requirements: 17.3 (Newsletter Email Capture)

CREATE TABLE newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(320) NOT NULL,
  page_url VARCHAR(2048),
  subscribed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT newsletter_subscribers_email_unique UNIQUE (email)
);

ALTER TABLE newsletter_subscribers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_insert_newsletter"
  ON newsletter_subscribers FOR INSERT
  TO anon WITH CHECK (true);

CREATE POLICY "service_role_all_newsletter"
  ON newsletter_subscribers FOR ALL
  TO service_role USING (true);
