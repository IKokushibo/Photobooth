// the url the invite qr code points at. set VITE_BOOTH_URL in vercel so the
// tree encodes the real deployment, or pass ?url= when testing locally.
const FALLBACK_BOOTH_URL = 'https://holiday-photobooth.vercel.app'

export function boothUrl(): string {
  const fromQuery = new URLSearchParams(window.location.search).get('url')
  if (fromQuery) return fromQuery
  const fromEnv = import.meta.env.VITE_BOOTH_URL as string | undefined
  return fromEnv || FALLBACK_BOOTH_URL
}

// the name of the booth itself, on the invite and in the app chrome
export const BOOTH_NAME = 'christmas photobooth'
// printed on the strip footer, and the line the invite leads with
export const PARTY_NAME = 'merry christmas'
export const PARTY_YEAR = new Date().getFullYear()
// the date printed under the name on every strip, as the booth starts with it
export const PARTY_DATE = 'December 24, 2026'
