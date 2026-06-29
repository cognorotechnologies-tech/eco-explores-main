# Requirements Document

## Introduction

The EcoExplores admin dashboard at `/admin` currently provides basic stat cards and a flat activity feed. This upgrade transforms it into a revenue-driving operations hub that enables the owner and employees to respond faster to leads, track conversion metrics, visualize the sales pipeline, and make data-driven decisions about the Himalayan eco-tourism business.

## Glossary

- **Dashboard**: The admin landing page at `/admin` that displays operational metrics, pipeline state, and activity
- **Pipeline_Widget**: A visual component showing quote requests grouped by their lifecycle status with associated revenue values
- **Quote_Request**: A customer inquiry record in the `quote_requests` table containing destination, group size, status, and contact details
- **SLA_Threshold**: The maximum acceptable time (4 hours) between quote creation and first response (status change from "new")
- **Conversion_Rate**: The ratio of quotes reaching "confirmed" status to total quotes within a given period
- **Response_Time**: The elapsed time between a quote's `created_at` timestamp and its first status change away from "new"
- **Activity_Timeline**: A chronological feed of system events including quote submissions, status changes, blog publishes, and package updates
- **Quick_Actions_Panel**: A section providing one-click shortcuts for common admin operations
- **Owner**: An admin user with role "owner" who has full access to all dashboard data
- **Employee**: An admin user with role "employee" who has restricted access to dashboard data
- **Priority_Quote**: A quote request with destination "ladakh" or explicitly marked as high priority
- **Sparkline**: A small inline chart showing trend data without axes or labels
- **UTM_Data**: Campaign tracking parameters stored in the `utm_data` JSON field of quote requests

## Requirements

### Requirement 1: Revenue Pipeline Widget

**User Story:** As an owner, I want to see quote values grouped by pipeline status, so that I can understand the revenue potential at each stage.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Pipeline_Widget SHALL display quote counts and estimated revenue grouped by each Quote_Request status (new, contacted, quoted, confirmed, cancelled)
2. THE Pipeline_Widget SHALL calculate estimated revenue per quote using the formula: group_size multiplied by the base price of the associated tour package
3. WHEN no tour package is associated with a Quote_Request, THE Pipeline_Widget SHALL use a configurable default value per person for revenue estimation
4. WHILE the admin user role is "employee", THE Pipeline_Widget SHALL display quote counts only without revenue figures

### Requirement 2: Conversion Rate Metric

**User Story:** As an owner, I want to see my quote-to-booking conversion rate with trend data, so that I can measure business performance over time.

#### Acceptance Criteria

1. THE Dashboard SHALL display the Conversion_Rate as a percentage calculated from quotes reaching "confirmed" status divided by total quotes within the selected period
2. THE Dashboard SHALL display a trend indicator comparing the current period Conversion_Rate to the previous equivalent period
3. WHEN the trend is positive, THE Dashboard SHALL display an upward arrow with a green color indicator
4. WHEN the trend is negative, THE Dashboard SHALL display a downward arrow with a red color indicator
5. THE Dashboard SHALL default the comparison period to the last 30 days versus the preceding 30 days

### Requirement 3: Average Response Time Metric

**User Story:** As an owner, I want to see how quickly my team responds to new quotes, so that I can ensure timely follow-up.

#### Acceptance Criteria

1. THE Dashboard SHALL display the average Response_Time across all quotes that have moved beyond "new" status within the last 30 days
2. THE Dashboard SHALL format Response_Time in hours and minutes (e.g., "2h 34m")
3. WHEN a quote has no status change recorded, THE Dashboard SHALL exclude that quote from the average calculation
4. WHILE the average Response_Time exceeds the SLA_Threshold, THE Dashboard SHALL display the metric with a warning color indicator

### Requirement 4: Revenue by Destination Breakdown

**User Story:** As an owner, I want to see revenue distribution across destinations, so that I can identify which regions drive the most business.

#### Acceptance Criteria

1. THE Dashboard SHALL display estimated revenue grouped by destination (Himachal, Uttarakhand, Ladakh)
2. THE Dashboard SHALL display both the absolute value and percentage share for each destination
3. WHEN a destination has zero quotes in the current period, THE Dashboard SHALL display that destination with a zero value rather than omitting the destination

### Requirement 5: Lead Pipeline Visualization

**User Story:** As an owner, I want a visual kanban-style pipeline of my quotes, so that I can see the sales funnel at a glance and advance leads quickly.

#### Acceptance Criteria

1. THE Dashboard SHALL display Quote_Requests in a columnar layout with one column per status (new, contacted, quoted, confirmed, cancelled)
2. THE Dashboard SHALL display the count and total estimated value at the top of each status column
3. THE Dashboard SHALL order quotes within each column by `created_at` descending (most recent first)
4. WHEN a Quote_Request has destination "ladakh" or priority "high", THE Pipeline_Widget SHALL display a color-coded high-priority indicator on that quote card
5. WHEN an admin clicks the advance action on a quote card, THE Dashboard SHALL update the quote status to the next sequential status
6. WHILE the admin user role is "employee", THE Dashboard SHALL allow status advancement but hide revenue values in the pipeline columns

### Requirement 6: Quick Actions Panel

**User Story:** As an admin, I want one-click shortcuts for common tasks, so that I can act on leads and content without navigating away from the dashboard.

#### Acceptance Criteria

1. THE Quick_Actions_Panel SHALL display a WhatsApp link pre-filled with the phone number of the most recent Quote_Request in "new" status
2. WHEN no Quote_Request exists in "new" status, THE Quick_Actions_Panel SHALL disable the WhatsApp action and display "No pending quotes"
3. THE Quick_Actions_Panel SHALL display a direct link to create a new tour package at `/admin/packages`
4. THE Quick_Actions_Panel SHALL display a direct link to create a new blog post at `/admin/blog/new`
5. THE Activity_Timeline SHALL display a "Mark as Contacted" button on each quote entry that is currently in "new" status
6. WHEN an admin clicks "Mark as Contacted", THE Dashboard SHALL update the Quote_Request status to "contacted" and log the action in activity_logs

### Requirement 7: SLA Breach Alerts

**User Story:** As an owner, I want to be alerted about quotes that have not received a timely response, so that I can prevent lost leads.

#### Acceptance Criteria

1. WHEN a Quote_Request in "new" status has a `created_at` older than 4 hours from the current time, THE Dashboard SHALL display an SLA breach warning for that quote
2. THE Dashboard SHALL display the total count of SLA-breaching quotes prominently in the alerts section
3. THE Dashboard SHALL display each SLA-breaching quote with the customer name, destination, and elapsed time since creation
4. WHEN a Priority_Quote in "new" status has not been contacted, THE Dashboard SHALL display a separate high-priority alert regardless of elapsed time

### Requirement 8: Upcoming Consultations Alert

**User Story:** As an admin, I want to see upcoming consultation bookings, so that I can prepare for scheduled calls.

#### Acceptance Criteria

1. THE Dashboard SHALL display consultation bookings scheduled for today and tomorrow from the `consultation_bookings` table
2. THE Dashboard SHALL order upcoming consultations by scheduled time ascending
3. THE Dashboard SHALL display the customer name, scheduled time, and booking status for each consultation
4. WHEN no consultations are scheduled for today or tomorrow, THE Dashboard SHALL display "No upcoming consultations"

### Requirement 9: Quote Volume Trend Chart

**User Story:** As an owner, I want to see quote submission trends, so that I can identify busy periods and marketing effectiveness.

#### Acceptance Criteria

1. THE Dashboard SHALL display a Sparkline or bar chart showing daily quote submission counts for the last 7 days
2. THE Dashboard SHALL label each data point with the day of the week
3. THE Dashboard SHALL render the chart using lightweight SVG or CSS without importing a charting library larger than 50KB gzipped
4. WHEN a day has zero quotes, THE Dashboard SHALL display that day with a zero-height bar or zero-value data point

### Requirement 10: Top Destinations Chart

**User Story:** As an owner, I want to see which destinations are most popular this month, so that I can adjust marketing and inventory.

#### Acceptance Criteria

1. THE Dashboard SHALL display a chart showing quote counts per destination for the current calendar month
2. THE Dashboard SHALL support rendering as either a pie chart or horizontal bar chart
3. THE Dashboard SHALL display the percentage share next to each destination segment

### Requirement 11: UTM Traffic Source Breakdown

**User Story:** As an owner, I want to see which marketing channels drive quote submissions, so that I can allocate marketing budget effectively.

#### Acceptance Criteria

1. THE Dashboard SHALL extract `utm_source` values from the `utm_data` JSON field of Quote_Requests within the last 30 days
2. THE Dashboard SHALL display a breakdown of quote counts grouped by `utm_source`
3. WHEN a Quote_Request has no `utm_data` or no `utm_source` field, THE Dashboard SHALL categorize that quote under "Direct / Unknown"
4. WHILE the admin user role is "employee", THE Dashboard SHALL hide the UTM traffic breakdown section

### Requirement 12: Newsletter Subscriber Count

**User Story:** As an owner, I want to see the current newsletter subscriber count on the dashboard, so that I can track audience growth.

#### Acceptance Criteria

1. THE Dashboard SHALL display the total count of records in the `newsletter_subscribers` table
2. THE Dashboard SHALL display the count of new subscribers added in the last 7 days alongside the total

### Requirement 13: Enhanced Activity Timeline

**User Story:** As an admin, I want a rich activity feed showing all system events with filtering, so that I can track what happened and who did it.

#### Acceptance Criteria

1. THE Activity_Timeline SHALL display events including: quote submissions, quote status changes, blog post publishes, and package updates
2. THE Activity_Timeline SHALL display relative timestamps (e.g., "2 hours ago", "yesterday")
3. THE Activity_Timeline SHALL display the actor name (admin user who performed the action) for status changes and content updates
4. THE Activity_Timeline SHALL provide filter controls to show events by type (quotes, content, all)
5. WHEN a quote submission event is displayed, THE Activity_Timeline SHALL show the customer name, destination, and group size
6. THE Activity_Timeline SHALL load the 20 most recent events initially and support loading older events on demand

### Requirement 14: Role-Based Data Visibility

**User Story:** As an owner, I want employees to see operational data without sensitive revenue metrics, so that I can maintain appropriate information boundaries.

#### Acceptance Criteria

1. WHILE the admin user role is "employee", THE Dashboard SHALL hide revenue figures, conversion rates, and UTM analytics
2. WHILE the admin user role is "employee", THE Dashboard SHALL display quote counts, pipeline status, SLA alerts, activity timeline, and quick actions
3. WHILE the admin user role is "owner", THE Dashboard SHALL display all widgets and metrics without restriction

### Requirement 15: Performance and Responsiveness

**User Story:** As an admin, I want the dashboard to load quickly and work on mobile, so that I can check business status from any device.

#### Acceptance Criteria

1. THE Dashboard SHALL fetch all required data using batched parallel queries to avoid sequential request waterfalls
2. THE Dashboard SHALL render a complete layout within 3 seconds on a standard broadband connection
3. WHEN viewed on a screen narrower than 768px, THE Dashboard SHALL stack all widget cards vertically in a single column
4. WHEN viewed on a screen narrower than 768px, THE Pipeline_Widget SHALL display as a compact list view instead of horizontal columns
5. THE Dashboard SHALL use no charting dependency larger than 50KB gzipped (recharts or custom SVG)
