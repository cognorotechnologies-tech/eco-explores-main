-- Migration: Add utm_data JSONB column to quote_requests
-- Task: 5.2
-- Requirements: 4.4 (UTM Parameter Capture on Lead Submissions)

ALTER TABLE quote_requests ADD COLUMN utm_data JSONB DEFAULT NULL;
