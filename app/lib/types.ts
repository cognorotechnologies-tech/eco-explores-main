export type Destination = 'himachal' | 'uttarakhand' | 'ladakh' | 'general';
export type SectionTag = 'hero' | 'gallery' | 'package' | 'destination' | 'team' | 'blog' | 'misc' | 'avatars';
export type QuoteStatus = 'new' | 'contacted' | 'quoted' | 'confirmed' | 'cancelled';

export type MediaItem = {
  id: string;
  filename: string;
  originalName?: string;
  url: string;
  storagePath?: string;
  sourceType: 'upload' | 'url';
  altText: string;
  caption?: string;
  sectionTag: SectionTag;
  packageId?: string;
  destination: Destination;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
};

export type TourPackage = {
  id: string;
  name: string;
  slug: string;
  destination: Destination;
  category: 'tour' | 'trek' | 'spiritual' | 'honeymoon';
  durationDays: number;
  priceFrom: number;
  pricePer: 'person' | 'couple';
  tagline: string;
  description: string;
  itinerary: { day: number; title: string; description: string }[];
  inclusions: string[];
  exclusions: string[];
  highlights: string[];
  heroImageId: string;
  imageIds: string[];
  difficulty: string;
  bestSeason: string;
  groupSizeMin: number;
  groupSizeMax: number;
  isActive: boolean;
  isFeatured: boolean;
  isSeasonalPromo: boolean;
  promoLabel?: string;
  sortOrder: number;
  seoTitle?: string;
  seoDescription?: string;
};

export type QuoteRequest = {
  id: string;
  fullName: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  city?: string;
  destination: Destination;
  packageId?: string;
  travelMonth: string;
  travelYear: number;
  durationPreference?: string;
  groupSize: number;
  groupType?: string;
  hotelCategory?: string;
  mealPreference?: string;
  transportFrom?: string;
  transportType?: string;
  specialRequirements?: string;
  budgetRange?: string;
  source: string;
  status: QuoteStatus;
  assignedTo?: string;
  priority: 'normal' | 'high';
  internalNotes?: string;
  followUpDate?: string;
  createdAt: string;
  utm_data?: Record<string, string>;
};

export type SiteSetting = {
  key: string;
  value: string;
  type: 'text' | 'image_id' | 'boolean' | 'number' | 'json' | 'richtext';
  section: string;
  label: string;
  description?: string;
};

export type Contact = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  profession: string;
  city: string;
  state: string;
  source: string;
  tags: string[];
  hasBooked: boolean;
  lastContacted?: string;
};

export type Testimonial = {
  id: string;
  author: string;
  city: string;
  rating: number;
  text: string;
  packageId?: string;
  destination: Destination;
  photoUrl?: string;
  isFeatured: boolean;
  createdAt: string;
};

export type BlogPost = {
  id: string;
  slug: string;
  title: string;
  category: Destination;
  excerpt: string;
  body: string;
  coverImageId: string;
  readTime: string;
  publishedAt: string;
};

// --- Admin & RBAC Types ---

export type AdminRole = 'owner' | 'employee';

export type AdminUser = {
  id: string;
  authUserId: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  createdAt: string;
};

export type ActivityLog = {
  id: string;
  actorId: string;
  entityType: string;
  entityId: string;
  action: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

// --- Webhook Types ---

export interface WebhookPayload {
  quoteId: string;
  fullName: string;
  phone: string;
  destination: string;
  travelMonth: string;
  groupSize: number;
}

export interface WebhookTarget {
  type: 'n8n' | 'wati' | 'brevo';
  url: string;
  authHeader?: string;
}

// --- Contact Import Types ---

export interface ImportResult {
  totalRows: number;
  imported: number;
  skippedDuplicates: number;
  failedRows: number;
}

export interface ColumnMapping {
  [csvColumn: string]: 'name' | 'phone' | 'email' | 'city' | 'state' | 'source' | 'tags' | null;
}

// --- SEO Types ---

export interface TourJsonLd {
  '@context': 'https://schema.org';
  '@type': 'TouristTrip';
  name: string;
  description: string;
  touristType: string;
  itinerary?: object;
  offers: object;
  provider: object;
  image?: string;
  temporalCoverage?: string;
}
