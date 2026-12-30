import { connectDB, disconnectDB } from '../config/db.js';
import { SiteTemplateModel } from '../modules/trainers/site-template.model.js';

const DEFAULT_TEMPLATES = [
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
] as const;

async function main() {
  await connectDB();
  let upserted = 0;

  for (const tpl of DEFAULT_TEMPLATES) {
    await SiteTemplateModel.findOneAndUpdate(
      { key: tpl.key },
      { $set: tpl },
      { upsert: true, new: true }
    );
    upserted += 1;
  }

  console.log(`SEEDED_SITE_TEMPLATES=${upserted}`);
  await disconnectDB();
}

main().catch((err) => {
  console.error('Failed to seed site templates:', err);
  process.exit(1);
});
