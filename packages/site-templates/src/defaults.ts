import type {
  SiteTemplateMeta,
  TrainerSiteContent,
  TrainerSiteTheme,
} from '@fitpro/shared-types';

export const BUILTIN_SITE_TEMPLATES: SiteTemplateMeta[] = [
  {
    key: 'clinical-forest',
    name: 'Clinical Wellness',
    tagline: 'Trust-first layout for sustainable fat loss & nutrition coaching',
    description:
      'Deep Forest & Teal identity with structured credentials, step-by-step coaching process, transformations, and WhatsApp-first consultation capture.',
    category: 'wellness',
    previewImageUrl: '/images/workout-active-hero.jpg',
    accentColor: '#0D8075',
    supportsDark: false,
    isActive: true,
    isFeatured: true,
    sortOrder: 1,
    defaultTheme: {
      accentColor: '#0D8075',
      secondaryColor: '#10251F',
      surfaceMode: 'light',
      buttonStyle: 'rounded',
    },
  },
  {
    key: 'editorial-coach',
    name: 'Editorial Studio',
    tagline: 'Warm alabaster minimalism with refined display typography',
    description:
      'Magazine-inspired layout with generous whitespace, calm editorial hierarchy, asymmetric hero, credentials strip, programs, and FAQ accordion.',
    category: 'editorial',
    previewImageUrl: '/images/exercise-core-demo.jpg',
    accentColor: '#1F4E46',
    supportsDark: false,
    isActive: true,
    isFeatured: true,
    sortOrder: 2,
    defaultTheme: {
      accentColor: '#1F4E46',
      secondaryColor: '#292524',
      surfaceMode: 'light',
      buttonStyle: 'sharp',
    },
  },
  {
    key: 'athletic-obsidian',
    name: 'Obsidian Performance',
    tagline: 'High-contrast dark showcase for strength & physique coaches',
    description:
      'Bold dark charcoal canvas with crisp metric tiles, high-impact hero, intensity-focused program cards, before/after results, and direct application form.',
    category: 'performance',
    previewImageUrl: '/images/exercise-strength-demo.jpg',
    accentColor: '#10B981',
    supportsDark: true,
    isActive: true,
    isFeatured: true,
    sortOrder: 3,
    defaultTheme: {
      accentColor: '#10B981',
      secondaryColor: '#0B1210',
      surfaceMode: 'dark',
      buttonStyle: 'sharp',
    },
  },
  {
    key: 'minimal-creator',
    name: 'Creator Link-in-Bio',
    tagline: 'Compact mobile-first page built for Instagram & YouTube bios',
    description:
      'Centered brand mark, concise pitch, quick action links, featured coaching plans, transformation proof, and a streamlined 3-field inquiry card.',
    category: 'creator',
    previewImageUrl: '/images/ex-cardio-hiit.jpg',
    accentColor: '#2563EB',
    supportsDark: false,
    isActive: true,
    isFeatured: false,
    sortOrder: 4,
    defaultTheme: {
      accentColor: '#2563EB',
      secondaryColor: '#0F172A',
      surfaceMode: 'light',
      buttonStyle: 'pill',
    },
  },
];

export function getDefaultThemeForTemplate(templateKey: string): TrainerSiteTheme {
  const found = BUILTIN_SITE_TEMPLATES.find((t) => t.key === templateKey);
  return found ? { ...found.defaultTheme } : { ...BUILTIN_SITE_TEMPLATES[0].defaultTheme };
}

export function buildDefaultSiteContent(seed?: {
  brandName?: string;
  coachName?: string;
  bio?: string;
  specialization?: string[];
  experienceYears?: number;
  logoUrl?: string;
  heroImageUrl?: string;
  certifications?: string[];
  contactPhone?: string;
  transformations?: TrainerSiteContent['transformations'];
}): TrainerSiteContent {
  const brandName = seed?.brandName || seed?.coachName || 'Your Coaching Brand';
  const years = seed?.experienceYears ?? 5;
  const specs =
    seed?.specialization && seed.specialization.length > 0
      ? seed.specialization
      : ['Fat Loss', 'Muscle Gain', 'Home-Cooked Indian Diets'];

  return {
    brandName,
    tagline: `Online Fitness & Nutrition Coaching`,
    logoUrl: seed?.logoUrl || '',
    heroHeadline: `Build lasting strength without crash diets.`,
    heroSubheadline:
      seed?.bio ||
      `Personalized training routines, macro-balanced Indian meals, and weekly accountability tailored to your schedule and goals.`,
    heroCtaLabel: 'Apply for coaching',
    heroImageUrl: seed?.heroImageUrl || '',
    aboutHeading: 'Coaching built around real life',
    aboutBody:
      'No generic PDF plans or extreme restrictions. Every client gets a structured training split, practical nutrition targets built from everyday foods, weekly check-ins, and direct feedback to keep momentum steady.',
    experienceYears: years,
    specialization: specs,
    certifications:
      seed?.certifications && seed.certifications.length > 0
        ? seed.certifications
        : ['Certified Personal Trainer', 'Sports Nutrition Specialist'],
    stats: [
      { value: `${years}+`, label: 'Years coaching' },
      { value: '120+', label: 'Clients coached' },
      { value: '4.9/5', label: 'Client rating' },
    ],
    programs: [
      {
        id: 'prog-1',
        title: '1-on-1 Transformation',
        duration: '12 Weeks',
        priceLabel: 'Most popular',
        description: 'Complete custom workout split, flexible diet planning, and weekly check-ins.',
        features: [
          'Personalized weekly workout plan',
          'Macro-balanced Indian meal guide',
          'Weekly progress review & adjustments',
          'Direct WhatsApp accountability',
        ],
        featured: true,
      },
      {
        id: 'prog-2',
        title: 'Nutrition & Lifestyle Reset',
        duration: '8 Weeks',
        priceLabel: 'Flexible start',
        description: 'Ideal for busy professionals focusing on sustainable fat loss and energy.',
        features: [
          'Home-cooked meal framework',
          'Dining-out & travel guidelines',
          'Habit & step-count targets',
        ],
        featured: false,
      },
    ],
    transformations:
      seed?.transformations && seed.transformations.length > 0
        ? seed.transformations
        : [
            {
              clientName: 'Pooja M.',
              description: 'Lost 9 kg in 12 weeks while keeping her family meals.',
            },
            {
              clientName: 'Amit K.',
              description: 'Gained 4 kg lean muscle and improved lower-back mobility.',
            },
          ],
    testimonials: [
      {
        id: 'test-1',
        name: 'Riya S.',
        result: '-7.5 kg in 10 weeks',
        quote:
          'First program I actually stayed consistent with. The workouts fit my office hours and the food plan was completely realistic.',
      },
      {
        id: 'test-2',
        name: 'Vikram D.',
        result: 'Strength & stamina',
        quote:
          'Weekly check-ins kept me honest even during travel. Form feedback alone made a massive difference.',
      },
    ],
    faqs: [
      {
        id: 'faq-1',
        question: 'Do I need a gym membership?',
        answer:
          'No. Plans are tailored to your setup—commercial gym, home dumbbells, or bodyweight-only routines.',
      },
      {
        id: 'faq-2',
        question: 'Can I eat regular Indian vegetarian meals?',
        answer:
          'Yes. Meal plans are built around your food preferences, allergies, and dishes already cooked at home.',
      },
      {
        id: 'faq-3',
        question: 'How do weekly check-ins work?',
        answer:
          'Once a week you submit your weight, adherence, sleep, and energy updates inside FitPro and receive tailored feedback.',
      },
    ],
    socials: {
      instagram: '',
      youtube: '',
      linkedin: '',
      website: '',
    },
    contactPhone: seed?.contactPhone || '',
    contactEmail: '',
    showWhatsApp: true,
    footerNote: `Powered by FitPro`,
    seo: {
      title: `${brandName} — Online Fitness Coaching`,
      description:
        seed?.bio ||
        `Personalized workout and nutrition coaching with ${brandName}. Apply now to start your transformation.`,
      ogImageUrl: seed?.heroImageUrl || '',
    },
  };
}
