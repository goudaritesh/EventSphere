import { getCategoryFallbackImage, resolveEventImage } from '../utils/eventImages';

export default function EventImage({
  event,
  alt,
  className = 'h-full w-full object-cover',
}) {
  const src = resolveEventImage(event);
  const fallback = getCategoryFallbackImage(event?.category);

  return (
    <img
      src={src}
      alt={alt || event?.name || 'Event cover image'}
      loading="lazy"
      className={className}
      onError={(e) => {
        if (!e.currentTarget.dataset.fallbackApplied) {
          e.currentTarget.dataset.fallbackApplied = '1';
          e.currentTarget.src = fallback;
        }
      }}
    />
  );
}
