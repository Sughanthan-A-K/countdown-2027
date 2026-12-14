const DOOMSDAY_CACHE_NAME = 'doomsday-video-cache-v1';

/**
 * Preloads and caches the Doomsday video locally using the browser Cache API
 * (persists across reloads and works offline, unlike 5MB-limited localStorage).
 * Returns a local blob: URL for zero-buffering playback on mobile and TV.
 */
export async function getOrCacheDoomsdayVideoUrl(videoUrl) {
  try {
    if (typeof window === 'undefined') return videoUrl;

    if ('caches' in window) {
      const cache = await caches.open(DOOMSDAY_CACHE_NAME);
      let cachedResponse = await cache.match(videoUrl);

      if (!cachedResponse) {
        const networkResponse = await fetch(videoUrl, { mode: 'cors' });
        if (!networkResponse.ok) return videoUrl;
        await cache.put(videoUrl, networkResponse.clone());
        cachedResponse = networkResponse;
      }

      const blob = await cachedResponse.blob();
      return URL.createObjectURL(blob);
    }

    // Fallback when Cache API is unavailable: still buffer into a local Blob URL
    const response = await fetch(videoUrl);
    if (!response.ok) return videoUrl;
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  } catch (_) {
    return videoUrl;
  }
}
