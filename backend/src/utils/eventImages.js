const TITLE_IMAGE_RULES = [
  [/indie/i, '/images/events/indie-night.webp'],
  [
    /symphony|orchestra|classical music/i,
    '/images/events/symphony-live.webp',
  ],
  [/acoustic|unplugged|guitar/i, '/images/events/acoustic-sessions.webp'],
  [/electronic|edm|dj|pulse|techno/i, '/images/events/electronic-pulse.webp'],
  [/cloud|aws|devops|kubernetes/i, '/images/events/cloud-summit.webp'],
  [/product|leaders|forum|business/i, '/images/events/product-leaders.webp'],
  [
    /ai\b|artificial intelligence|ml|machine learning/i,
    '/images/events/ai-builders.webp',
  ],
  [/design|ui|ux|figma/i, '/images/events/design-systems.webp'],
  [
    /champion|cup|football|cricket|stadium/i,
    '/images/events/champions-cup.webp',
  ],
  [/badminton|tennis|shuttle/i, '/images/events/badminton-open.webp'],
  [/marathon|run|race|athletics/i, '/images/events/marathon-expo.webp'],
  [/futsal|soccer|turf/i, '/images/events/futsal-clash.webp'],
  [/moonlight|stage|broadway/i, '/images/events/moonlight-stage.webp'],
  [/drama|play|shakespeare/i, '/images/events/classic-drama.webp'],
  [/comedy|improv|stand-?up/i, '/images/events/comedy-gala.webp'],
  [/folk|heritage|dance|cultural/i, '/images/events/folk-heritage.webp'],
  [/js\b|javascript|react|node/i, '/images/events/js-summit.webp'],
  [/full-?stack|meetup|hackathon/i, '/images/events/fullstack-meetup.webp'],
  [/devsecops|security|cyber|server/i, '/images/events/devsecops.webp'],
  [/open source|linux|community/i, '/images/events/open-source.webp'],
  [/food|culinary|street/i, '/images/events/food-culture.webp'],
  [/startup|demo|pitch|founder/i, '/images/events/startup-demo.webp'],
  [/photo|camera|architecture/i, '/images/events/photo-walk.webp'],
  [/carnival|creators|fair/i, '/images/events/creators-carnival.webp'],
];

const CATEGORY_DEFAULT_IMAGES = {
  Concert: '/images/events/indie-night.webp',
  Conference: '/images/events/cloud-summit.webp',
  Sports: '/images/events/champions-cup.webp',
  Theatre: '/images/events/moonlight-stage.webp',
  Technology: '/images/events/js-summit.webp',
  Other: '/images/events/creators-carnival.webp',
};

const isSafeImageUrl = (value) => {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  return (
    trimmed.startsWith('/images/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
};

const normalizeLocalEventImage = (url) =>
  url.replace(/^(\/images\/events\/.+)\.(jpg|jpeg|png)$/i, '$1.webp');

const resolveEventImageUrl = ({
  name = '',
  category = '',
  imageUrl = '',
} = {}) => {
  if (isSafeImageUrl(imageUrl)) {
    return normalizeLocalEventImage(imageUrl.trim());
  }

  for (const [pattern, path] of TITLE_IMAGE_RULES) {
    if (pattern.test(name)) {
      return path;
    }
  }

  const normalizedCategory = String(category || '')
    .trim()
    .toLowerCase();
  const categoryMatch = Object.entries(CATEGORY_DEFAULT_IMAGES).find(
    ([key]) => key.toLowerCase() === normalizedCategory
  );

  return categoryMatch ? categoryMatch[1] : CATEGORY_DEFAULT_IMAGES.Other;
};

module.exports = {
  CATEGORY_DEFAULT_IMAGES,
  isSafeImageUrl,
  resolveEventImageUrl,
};
