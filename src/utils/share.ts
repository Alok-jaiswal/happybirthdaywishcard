const SHARE_MESSAGE =
  'Hey Neetu! ❤️ I made a little birthday surprise for you. Open this and enjoy your special day! 🎀';

/** The live URL of this site, built dynamically — never hardcoded. */
export function getShareUrl(): string {
  if (typeof window === 'undefined') return '';
  const { origin, pathname, search } = window.location;
  // Ignore query params (dev tooling) but keep the clean page URL.
  return `${origin}${pathname}${search && !search.includes('vite') ? search : ''}`;
}

/** Open WhatsApp with the share message + the live site link. */
export function shareOnWhatsApp(): void {
  const text = `${SHARE_MESSAGE}\n\n${getShareUrl()}`;
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}
