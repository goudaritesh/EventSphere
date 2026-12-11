const TITLE_IMAGE_RULES = [
  [/indie/i, '/images/events/indie-night.jpg'],
  [/symphony|orchestra|classical music/i, '/images/events/symphony-live.jpg'],
  [/acoustic|unplugged|guitar/i, '/images/events/acoustic-sessions.jpg'],
  [/electronic|edm|dj|pulse|techno/i, '/images/events/electronic-pulse.jpg'],
  [/cloud|aws|devops|kubernetes/i, '/images/events/cloud-summit.jpg'],
  [/product|leaders|forum|business/i, '/images/events/product-leaders.jpg'],
  [
    /ai\b|artificial intelligence|ml|machine learning/i,
    '/images/events/ai-builders.jpg',
  ],
  [/design|ui|ux|figma/i, '/images/events/design-systems.jpg'],
  [
    /champion|cup|football|cricket|stadium/i,
    '/images/events/champions-cup.jpg',
  ],
  [/badminton|tennis|shuttle/i, '/images/events/badminton-open.jpg'],
  [/marathon|run|race|athletics/i, '/images/events/marathon-expo.jpg'],
  [/futsal|soccer|turf/i, '/images/events/futsal-clash.jpg'],
  [/moonlight|stage|broadway/i, '/images/events/moonlight-stage.jpg'],
  [/drama|play|shakespeare/i, '/images/events/classic-drama.jpg'],
  [/comedy|improv|stand-?up/i, '/images/events/comedy-gala.jpg'],
  [/folk|heritage|dance|cultural/i, '/images/events/folk-heritage.jpg'],
  [/js\b|javascript|react|node/i, '/images/events/js-summit.jpg'],
  [/full-?stack|meetup|hackathon/i, '/images/events/fullstack-meetup.jpg'],
  [/devsecops|security|cyber|server/i, '/images/events/devsecops.jpg'],
  [/open source|linux|community/i, '/images/events/open-source.jpg'],
  [/food|culinary|street/i, '/images/events/food-culture.jpg'],
  [/startup|demo|pitch|founder/i, '/images/events/startup-demo.jpg'],
  [/photo|camera|architecture/i, '/images/events/photo-walk.jpg'],
  [/carnival|creators|fair/i, '/images/events/creators-carnival.jpg'],
];

const CATEGORY_DEFAULT_IMAGES = {
  Concert: '/images/events/indie-night.jpg',
  Conference: '/images/events/cloud-summit.jpg',
  Sports: '/images/events/champions-cup.jpg',
  Theatre: '/images/events/moonlight-stage.jpg',
  Technology: '/images/events/js-summit.jpg',
  Other: '/images/events/creators-carnival.jpg',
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

const resolveEventImageUrl = ({
  name = '',
  category = '',
  imageUrl = '',
} = {}) => {
  if (isSafeImageUrl(imageUrl)) {
    return imageUrl.trim();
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
