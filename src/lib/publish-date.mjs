// A post goes live on its date, not when it is merged.
// The date in a post's front matter is a calendar day; it counts as reached once that day has begun in
// New York. The deploy workflow rebuilds every 6 hours, so a post merged early appears with the first
// build of its day (about 1:17 AM New York time). A post dated in the future is left out of every list,
// the search index, the sitemap and the series links, and its page is not built until then.

const TIME_ZONE = 'America/New_York';

// Today's date in New York as YYYY-MM-DD.
export function todayHere(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

// date: a Date (front matter read by Astro or js-yaml, midnight UTC) or a YYYY-MM-DD string.
export function isOut(date, draft = false) {
  if (draft) return false;
  if (date == null) return true;
  const day = date instanceof Date ? date.toISOString().slice(0, 10) : String(date).slice(0, 10);
  return day <= todayHere();
}
