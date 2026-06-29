import type { BlogPost, Contact, MediaItem, QuoteRequest, SiteSetting, TourPackage } from './types';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validUuid(value?: string | null) {
  return Boolean(value && uuidPattern.test(value));
}

export function compact<T extends Record<string, unknown>>(value: T) {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;
}

export function mediaFromRow(row: any): MediaItem {
  return {
    id: row.id,
    filename: row.filename,
    originalName: row.original_name ?? undefined,
    url: row.url,
    storagePath: row.storage_path ?? undefined,
    sourceType: row.source_type ?? 'url',
    altText: row.alt_text ?? '',
    caption: row.caption ?? undefined,
    sectionTag: row.section_tag ?? 'gallery',
    packageId: row.package_id ?? undefined,
    destination: row.destination ?? 'general',
    isActive: row.is_active ?? true,
    sortOrder: row.sort_order ?? 0,
    createdAt: row.created_at ?? new Date().toISOString()
  };
}

export function mediaToRow(item: Partial<MediaItem>) {
  return compact({
    id: validUuid(item.id) ? item.id : undefined,
    filename: item.filename,
    original_name: item.originalName,
    url: item.url,
    storage_path: item.storagePath,
    source_type: item.sourceType ?? 'url',
    alt_text: item.altText,
    caption: item.caption,
    section_tag: item.sectionTag,
    package_id: validUuid(item.packageId) ? item.packageId : undefined,
    destination: item.destination,
    is_active: item.isActive,
    sort_order: item.sortOrder
  });
}

export function packageFromRow(row: any): TourPackage {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    destination: row.destination,
    category: row.category,
    durationDays: row.duration_days,
    priceFrom: row.price_from,
    pricePer: row.price_per ?? 'person',
    tagline: row.tagline ?? '',
    description: row.description ?? '',
    itinerary: row.itinerary_json ?? [],
    inclusions: row.inclusions ?? [],
    exclusions: row.exclusions ?? [],
    highlights: row.highlights ?? [],
    heroImageId: row.hero_image_id ?? '',
    imageIds: Array.isArray(row.images_json) ? row.images_json : [],
    difficulty: row.difficulty ?? '',
    bestSeason: row.best_season ?? '',
    groupSizeMin: row.group_size_min ?? 1,
    groupSizeMax: row.group_size_max ?? 20,
    isActive: row.is_active ?? true,
    isFeatured: row.is_featured ?? false,
    isSeasonalPromo: row.is_seasonal_promo ?? false,
    promoLabel: row.promo_label ?? undefined,
    sortOrder: row.sort_order ?? 0,
    seoTitle: row.seo_title ?? undefined,
    seoDescription: row.seo_description ?? undefined
  };
}

export function packageToRow(item: Partial<TourPackage>) {
  return compact({
    id: validUuid(item.id) ? item.id : undefined,
    name: item.name,
    slug: item.slug,
    destination: item.destination,
    category: item.category,
    duration_days: item.durationDays,
    price_from: item.priceFrom,
    price_per: item.pricePer,
    tagline: item.tagline,
    description: item.description,
    itinerary_json: item.itinerary,
    inclusions: item.inclusions,
    exclusions: item.exclusions,
    highlights: item.highlights,
    hero_image_id: validUuid(item.heroImageId) ? item.heroImageId : undefined,
    images_json: item.imageIds?.filter(validUuid),
    difficulty: item.difficulty,
    best_season: item.bestSeason,
    group_size_min: item.groupSizeMin,
    group_size_max: item.groupSizeMax,
    is_active: item.isActive,
    is_featured: item.isFeatured,
    is_seasonal_promo: item.isSeasonalPromo,
    promo_label: item.promoLabel,
    sort_order: item.sortOrder,
    seo_title: item.seoTitle,
    seo_description: item.seoDescription
  });
}

export function quoteFromRow(row: any): QuoteRequest {
  return {
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    whatsapp: row.whatsapp ?? undefined,
    email: row.email ?? undefined,
    city: row.city ?? undefined,
    destination: row.destination,
    packageId: row.package_id ?? undefined,
    travelMonth: row.travel_month,
    travelYear: row.travel_year ?? new Date().getFullYear(),
    durationPreference: row.duration_preference ?? undefined,
    groupSize: row.group_size,
    groupType: row.group_type ?? undefined,
    hotelCategory: row.hotel_category ?? undefined,
    mealPreference: row.meal_preference ?? undefined,
    transportFrom: row.transport_from ?? undefined,
    transportType: row.transport_type ?? undefined,
    specialRequirements: row.special_requirements ?? undefined,
    budgetRange: row.budget_range ?? undefined,
    source: row.source ?? 'website',
    status: row.status ?? 'new',
    assignedTo: row.assigned_to ?? undefined,
    priority: row.priority ?? 'normal',
    internalNotes: row.internal_notes ?? undefined,
    followUpDate: row.follow_up_date ?? undefined,
    createdAt: row.created_at ?? new Date().toISOString()
  };
}

export function quoteToRow(item: Partial<QuoteRequest>) {
  return compact({
    id: validUuid(item.id) ? item.id : undefined,
    full_name: item.fullName,
    phone: item.phone,
    whatsapp: item.whatsapp,
    email: item.email,
    city: item.city,
    destination: item.destination,
    package_id: validUuid(item.packageId) ? item.packageId : undefined,
    travel_month: item.travelMonth,
    travel_year: item.travelYear,
    duration_preference: item.durationPreference,
    group_size: item.groupSize,
    group_type: item.groupType,
    hotel_category: item.hotelCategory,
    meal_preference: item.mealPreference,
    transport_from: item.transportFrom,
    transport_type: item.transportType,
    special_requirements: item.specialRequirements,
    budget_range: item.budgetRange,
    source: item.source,
    status: item.status,
    assigned_to: validUuid(item.assignedTo) ? item.assignedTo : undefined,
    priority: item.priority,
    internal_notes: item.internalNotes,
    follow_up_date: item.followUpDate
  });
}

export function settingFromRow(row: any): SiteSetting {
  return {
    key: row.key,
    value: row.value ?? '',
    type: row.type ?? 'text',
    section: row.section ?? 'general',
    label: row.label ?? row.key,
    description: row.description ?? undefined
  };
}

export function settingToRow(item: Partial<SiteSetting>) {
  return compact({
    key: item.key,
    value: item.value,
    type: item.type,
    section: item.section,
    label: item.label,
    description: item.description
  });
}

export function contactFromRow(row: any): Contact {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email ?? undefined,
    profession: row.profession ?? '',
    city: row.city ?? '',
    state: row.state ?? '',
    source: row.source ?? '',
    tags: row.tags ?? [],
    hasBooked: row.has_booked ?? false,
    lastContacted: row.last_contacted ?? undefined
  };
}

export function blogPostFromRow(row: any): BlogPost {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category ?? 'general',
    excerpt: row.excerpt ?? '',
    body: row.body ?? '',
    coverImageId: row.cover_image_id ?? '',
    readTime: row.read_time ?? '',
    publishedAt: row.published_at ?? ''
  };
}

export function blogPostToRow(item: Partial<BlogPost> & { publishedAt?: string | null }) {
  return compact({
    id: validUuid(item.id) ? item.id : undefined,
    slug: item.slug,
    title: item.title,
    category: item.category,
    excerpt: item.excerpt,
    body: item.body,
    cover_image_id: validUuid(item.coverImageId) ? item.coverImageId : (item.coverImageId || undefined),
    read_time: item.readTime,
    published_at: item.publishedAt === null ? null : item.publishedAt || undefined
  });
}
