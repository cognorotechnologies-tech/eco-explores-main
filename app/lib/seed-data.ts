import type { BlogPost, Contact, MediaItem, QuoteRequest, SiteSetting, Testimonial, TourPackage } from './types';

export const mediaLibrary: MediaItem[] = [
  {
    id: 'media-hero',
    filename: 'himalayan-hero.jpg',
    url: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1800&q=85',
    sourceType: 'url',
    altText: 'Golden Himalayan valley at sunrise',
    caption: 'Morning light over the high valleys',
    sectionTag: 'hero',
    destination: 'general',
    isActive: true,
    sortOrder: 1,
    createdAt: '2026-05-01T08:00:00.000Z'
  },
  {
    id: 'media-himachal',
    filename: 'himachal-pines.jpg',
    url: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1600&q=85',
    sourceType: 'url',
    altText: 'Pine forests and mountain ridges in Himachal Pradesh',
    sectionTag: 'destination',
    destination: 'himachal',
    isActive: true,
    sortOrder: 2,
    createdAt: '2026-05-01T08:00:00.000Z'
  },
  {
    id: 'media-uttarakhand',
    filename: 'uttarakhand-meadow.jpg',
    url: 'https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=1600&q=85',
    sourceType: 'url',
    altText: 'Green Uttarakhand meadow with snowy peaks',
    sectionTag: 'destination',
    destination: 'uttarakhand',
    isActive: true,
    sortOrder: 3,
    createdAt: '2026-05-01T08:00:00.000Z'
  },
  {
    id: 'media-ladakh',
    filename: 'ladakh-lake.jpg',
    url: 'https://images.unsplash.com/photo-1581793746485-04698e79a4e8?auto=format&fit=crop&w=1600&q=85',
    sourceType: 'url',
    altText: 'Blue Ladakh lake surrounded by bare mountains',
    sectionTag: 'destination',
    destination: 'ladakh',
    isActive: true,
    sortOrder: 4,
    createdAt: '2026-05-01T08:00:00.000Z'
  },
  {
    id: 'media-manali',
    filename: 'manali-kasol.jpg',
    url: 'https://images.unsplash.com/photo-1593181629936-11c609b8db9b?auto=format&fit=crop&w=1400&q=85',
    sourceType: 'url',
    altText: 'River valley near Manali and Kasol',
    sectionTag: 'package',
    destination: 'himachal',
    isActive: true,
    sortOrder: 5,
    createdAt: '2026-05-01T08:00:00.000Z'
  },
  {
    id: 'media-valley',
    filename: 'valley-of-flowers.jpg',
    url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1400&q=85',
    sourceType: 'url',
    altText: 'Flowering alpine meadow below mountain peaks',
    sectionTag: 'package',
    destination: 'uttarakhand',
    isActive: true,
    sortOrder: 6,
    createdAt: '2026-05-01T08:00:00.000Z'
  },
  {
    id: 'media-pangong',
    filename: 'pangong-circuit.jpg',
    url: 'https://images.unsplash.com/photo-1627394660142-a15d4d11cb99?auto=format&fit=crop&w=1400&q=85',
    sourceType: 'url',
    altText: 'Pangong lake with rugged Ladakh mountains',
    sectionTag: 'package',
    destination: 'ladakh',
    isActive: true,
    sortOrder: 7,
    createdAt: '2026-05-01T08:00:00.000Z'
  },
  {
    id: 'media-shrikhand',
    filename: 'shrikhand-mahadev.jpg',
    url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1400&q=85',
    sourceType: 'url',
    altText: 'Snowy sacred Himalayan peak',
    sectionTag: 'package',
    destination: 'himachal',
    isActive: true,
    sortOrder: 8,
    createdAt: '2026-05-01T08:00:00.000Z'
  },
  {
    id: 'media-expert',
    filename: 'priyanka-profile.jpg',
    url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=500&q=85',
    sourceType: 'url',
    altText: 'EcoExplores Himalayan travel expert portrait',
    sectionTag: 'team',
    destination: 'general',
    isActive: true,
    sortOrder: 9,
    createdAt: '2026-05-01T08:00:00.000Z'
  }
];

export const siteSettings: SiteSetting[] = [
  { key: 'hero_headline', value: 'The Mountains Are Calling. Will You Answer?', type: 'text', section: 'hero', label: 'Hero Headline' },
  { key: 'hero_subheadline', value: 'Handcrafted tours across Himachal, Uttarakhand and Leh Ladakh, led by people who live here.', type: 'text', section: 'hero', label: 'Hero Sub-headline' },
  { key: 'hero_image_id', value: 'media-hero', type: 'image_id', section: 'hero', label: 'Hero Background Image' },
  { key: 'urgency_enabled', value: 'true', type: 'boolean', section: 'urgency', label: 'Show Urgency Banner' },
  { key: 'urgency_headline', value: "Rohtang is Open. Pangong is Crystal Blue. You're Still at Your Desk.", type: 'text', section: 'urgency', label: 'Urgency Headline' },
  { key: 'urgency_subtext', value: 'Book any June-August package and get a free EcoExplores travel kit.', type: 'text', section: 'urgency', label: 'Urgency Sub-text' },
  { key: 'urgency_cta_text', value: 'Claim Offer - WhatsApp Now', type: 'text', section: 'urgency', label: 'Urgency CTA Text' },
  { key: 'urgency_deadline', value: '2026-08-31', type: 'text', section: 'urgency', label: 'Offer Deadline' },
  { key: 'himachal_hero_image_id', value: 'media-himachal', type: 'image_id', section: 'destinations', label: 'Himachal Hero Image' },
  { key: 'uttarakhand_hero_image_id', value: 'media-uttarakhand', type: 'image_id', section: 'destinations', label: 'Uttarakhand Hero Image' },
  { key: 'ladakh_hero_image_id', value: 'media-ladakh', type: 'image_id', section: 'destinations', label: 'Ladakh Hero Image' },
  { key: 'expert_name', value: 'Priyanka Luthra', type: 'text', section: 'team', label: 'Expert Name' },
  { key: 'expert_title', value: 'Himalayan Travel Expert · 12 Years Experience', type: 'text', section: 'team', label: 'Expert Title' },
  { key: 'expert_photo_id', value: 'media-expert', type: 'image_id', section: 'team', label: 'Expert Photo' },
  { key: 'contact_phone', value: '+91 93176 23773', type: 'text', section: 'contact', label: 'Phone Number' },
  { key: 'contact_email', value: 'info@ecoexplores.com', type: 'text', section: 'contact', label: 'Email Address' },
  { key: 'contact_address', value: 'Golden-I, Greater Noida West, UP', type: 'text', section: 'contact', label: 'Office Address' },
  { key: 'contact_whatsapp', value: '+919317623773', type: 'text', section: 'contact', label: 'WhatsApp Number' },
  { key: 'footer_tagline', value: 'Leave only footprints. Take only memories.', type: 'text', section: 'footer', label: 'Footer Tagline' }
];

export const tourPackages: TourPackage[] = [
  {
    id: 'pkg-manali-kasol',
    name: 'Manali and Kasol Slow Mountain Circuit',
    slug: 'manali-kasol-slow-mountain-circuit',
    destination: 'himachal',
    category: 'tour',
    durationDays: 6,
    priceFrom: 18900,
    pricePer: 'person',
    tagline: 'Apple orchards, riverside cafes, cedar forests and a pace that lets the mountains breathe.',
    description: 'A balanced Himachal journey for travellers who want beautiful stays, local food, unhurried exploration and reliable ground support from Delhi or Chandigarh.',
    itinerary: [
      { day: 1, title: 'Arrival in Manali', description: 'Check in, acclimatise and walk through Old Manali.' },
      { day: 2, title: 'Solang and local stories', description: 'Explore Solang valley, village trails and cafe culture.' },
      { day: 3, title: 'Kasol transfer', description: 'Drive along the Beas and Parvati valleys with scenic stops.' }
    ],
    inclusions: ['Hotels', 'Breakfast', 'Private transfers', 'Local trip captain'],
    exclusions: ['Flights', 'Lunch and dinner', 'Personal expenses'],
    highlights: ['6D / 5N', 'Private cab', 'Cafe trails'],
    heroImageId: 'media-manali',
    imageIds: ['media-manali', 'media-himachal', 'media-hero'],
    difficulty: 'Easy',
    bestSeason: 'March to June, October',
    groupSizeMin: 2,
    groupSizeMax: 14,
    isActive: true,
    isFeatured: true,
    isSeasonalPromo: true,
    promoLabel: 'Summer Favorite',
    sortOrder: 1
  },
  {
    id: 'pkg-valley-flowers',
    name: 'Valley of Flowers Monsoon Trek',
    slug: 'valley-of-flowers-monsoon-trek',
    destination: 'uttarakhand',
    category: 'trek',
    durationDays: 7,
    priceFrom: 15400,
    pricePer: 'person',
    tagline: 'A short Himalayan trek timed for wildflowers, mist, waterfalls and soft monsoon light.',
    description: 'Built for first-time trekkers and nature lovers, this itinerary handles permits, stays, meals and safe pacing while keeping the experience intimate.',
    itinerary: [
      { day: 1, title: 'Rishikesh to Govindghat', description: 'Mountain drive and briefing.' },
      { day: 2, title: 'Trek to Ghangaria', description: 'Gentle ascent through forests and riverside settlements.' },
      { day: 3, title: 'Valley of Flowers', description: 'Full day inside the national park.' }
    ],
    inclusions: ['Permits', 'Trek meals', 'Guide', 'Stays'],
    exclusions: ['Porter charges', 'Travel insurance', 'Personal gear'],
    highlights: ['UNESCO valley', 'Beginner friendly', 'Wildflowers'],
    heroImageId: 'media-valley',
    imageIds: ['media-valley', 'media-uttarakhand'],
    difficulty: 'Moderate',
    bestSeason: 'July to September',
    groupSizeMin: 1,
    groupSizeMax: 12,
    isActive: true,
    isFeatured: true,
    isSeasonalPromo: false,
    sortOrder: 2
  },
  {
    id: 'pkg-ladakh-pangong',
    name: 'Leh Ladakh Pangong Expedition',
    slug: 'leh-ladakh-pangong-expedition',
    destination: 'ladakh',
    category: 'tour',
    durationDays: 8,
    priceFrom: 32900,
    pricePer: 'person',
    tagline: 'High passes, monastery mornings, blue lakes and careful acclimatisation built into the route.',
    description: 'A premium Ladakh circuit for families, friends and couples who want dramatic landscapes without gambling on logistics or altitude planning.',
    itinerary: [
      { day: 1, title: 'Arrive in Leh', description: 'Rest and acclimatisation day.' },
      { day: 2, title: 'Leh monasteries', description: 'Visit Thiksey, Shey and Shanti Stupa.' },
      { day: 3, title: 'Nubra via Khardung La', description: 'Cross one of the great Himalayan passes.' }
    ],
    inclusions: ['Hotels', 'Breakfast and dinner', 'Inner line permits', 'Oxygen backup'],
    exclusions: ['Flights', 'Lunch', 'Adventure activities'],
    highlights: ['8D / 7N', 'Oxygen backup', 'Pangong stay'],
    heroImageId: 'media-pangong',
    imageIds: ['media-pangong', 'media-ladakh'],
    difficulty: 'Easy with altitude',
    bestSeason: 'June to September',
    groupSizeMin: 2,
    groupSizeMax: 16,
    isActive: true,
    isFeatured: true,
    isSeasonalPromo: true,
    promoLabel: 'Peak Season',
    sortOrder: 3
  },
  {
    id: 'pkg-shrikhand',
    name: 'Shrikhand Mahadev Sacred Trek',
    slug: 'shrikhand-mahadev-sacred-trek',
    destination: 'himachal',
    category: 'spiritual',
    durationDays: 8,
    priceFrom: 21900,
    pricePer: 'person',
    tagline: 'A demanding sacred trail for prepared trekkers, led with reverence and mountain discipline.',
    description: 'This is a high-effort spiritual trek with structured acclimatisation, local guidance and clear safety expectations from the first call.',
    itinerary: [
      { day: 1, title: 'Arrival and briefing', description: 'Meet the guide team and prepare gear.' },
      { day: 2, title: 'Base village trail', description: 'Begin the pilgrim route through forests.' },
      { day: 3, title: 'High camp push', description: 'Slow ascent and early rest.' }
    ],
    inclusions: ['Guide', 'Basic stays', 'Meals on trek', 'Permits'],
    exclusions: ['Personal porter', 'Gear rental', 'Travel to base'],
    highlights: ['Sacred peak', 'Tough grade', 'Local guides'],
    heroImageId: 'media-shrikhand',
    imageIds: ['media-shrikhand', 'media-himachal'],
    difficulty: 'Difficult',
    bestSeason: 'July',
    groupSizeMin: 4,
    groupSizeMax: 10,
    isActive: true,
    isFeatured: true,
    isSeasonalPromo: false,
    sortOrder: 4
  }
];

export const quoteRequests: QuoteRequest[] = [
  {
    id: 'quote-001',
    fullName: 'Rahul Sharma',
    phone: '+91 98765 43210',
    whatsapp: '+91 98765 43210',
    email: 'rahul@example.com',
    city: 'Delhi',
    destination: 'ladakh',
    packageId: 'pkg-ladakh-pangong',
    travelMonth: 'July',
    travelYear: 2026,
    groupSize: 4,
    groupType: 'Friends',
    hotelCategory: 'deluxe',
    source: 'website',
    status: 'new',
    priority: 'high',
    createdAt: '2026-05-10T11:30:00.000Z'
  },
  {
    id: 'quote-002',
    fullName: 'Nisha Mehta',
    phone: '+91 91234 56780',
    city: 'Noida',
    destination: 'himachal',
    packageId: 'pkg-manali-kasol',
    travelMonth: 'June',
    travelYear: 2026,
    groupSize: 2,
    groupType: 'Couple',
    source: 'instagram',
    status: 'contacted',
    priority: 'normal',
    createdAt: '2026-05-09T09:20:00.000Z'
  }
];

export const testimonials: Testimonial[] = [
  { id: 'test-1', author: 'Aditi Rao', city: 'Bengaluru', rating: 5, text: 'The Ladakh route felt calm, safe and personal. Priyanka planned acclimatisation better than any generic package we found.', packageId: 'pkg-ladakh-pangong', destination: 'ladakh', isFeatured: true, createdAt: '2026-04-20T10:00:00.000Z' },
  { id: 'test-2', author: 'Kabir Singh', city: 'Gurugram', rating: 5, text: 'Our Himachal trip had the right mix of comfort and real local texture. Nothing felt rushed.', packageId: 'pkg-manali-kasol', destination: 'himachal', isFeatured: true, createdAt: '2026-04-10T10:00:00.000Z' },
  { id: 'test-3', author: 'Megha Jain', city: 'Pune', rating: 5, text: 'The Valley of Flowers trek was beautifully paced. The team knew exactly when to slow us down and when to keep moving.', packageId: 'pkg-valley-flowers', destination: 'uttarakhand', isFeatured: true, createdAt: '2026-03-15T10:00:00.000Z' }
];

export const blogPosts: BlogPost[] = [
  { id: 'blog-1', slug: 'ladakh-altitude-planning', title: 'How to Plan Ladakh Without Losing Two Days to Altitude', category: 'ladakh', excerpt: 'A practical acclimatisation guide for first-time Leh travellers.', body: 'Ladakh rewards patience. The safest itineraries start with rest in Leh, gentle monastery visits and only then move toward Nubra and Pangong.', coverImageId: 'media-ladakh', readTime: '5 min', publishedAt: '2026-05-04' },
  { id: 'blog-2', slug: 'himachal-summer-family-route', title: 'A Better Himachal Summer Route for Families', category: 'himachal', excerpt: 'Skip the frantic checklist and choose a route with space to breathe.', body: 'Families usually enjoy Himachal most when transfers are shorter, stays are warmer and each day has one clear highlight.', coverImageId: 'media-himachal', readTime: '4 min', publishedAt: '2026-04-28' },
  { id: 'blog-3', slug: 'valley-of-flowers-season', title: 'When Does Valley of Flowers Actually Bloom?', category: 'uttarakhand', excerpt: 'A month-by-month view of the short Himalayan wildflower window.', body: 'The valley changes every week between July and September. The best dates depend on snowfall, rain and your tolerance for mist.', coverImageId: 'media-valley', readTime: '6 min', publishedAt: '2026-04-18' }
];

export const contacts: Contact[] = [
  { id: 'contact-1', name: 'Amit Verma', phone: '+91 90000 11111', email: 'amit@example.com', profession: 'HR Manager', city: 'Delhi', state: 'Delhi', source: 'Google Sheet', tags: ['corporate', 'ladakh'], hasBooked: false },
  { id: 'contact-2', name: 'Riya Kapoor', phone: '+91 90000 22222', profession: 'Teacher', city: 'Noida', state: 'UP', source: 'Referral', tags: ['treks'], hasBooked: true }
];
