/**
 * Server-only: loads Cara's Cal.com sessions and events for the site. Use from
 * getStaticProps only.
 *
 * Sessions = Cal.com "Links" (event types), read from the public API (no key needed):
 * - Title "Tarot - In person (60 min)": the first word picks the group (Life Coaching,
 *   Tarot, Reiki, Combined). The "(60 min)" part is tidied off on the card.
 * - A "Price: £55" line in the description is the full price shown on the card. If Cal.com
 *   charges less than that, the card shows the charge as a deposit.
 * - A "Cancellation: ..." line is for Cal.com's own booking page; the site leaves it off the
 *   rows and shows the policy once instead.
 * - "Hidden" links are left off the site; the order is her Cal.com order.
 *
 * Events = Cal.com "Events" (fixed-date workshops etc. with an RSVP page at cal.com/{slug}).
 * Their API needs a key: set CAL_API_KEY (Cal.com → Settings → Security → API keys). Keys
 * expire after a year at most; when one does, events hide (with a warning in the logs).
 * Without it the site simply shows no events.
 */
import type { CalBookingCategoryId, CalBookingEvent, CalEvent } from "@/lib/cal-booking-events";

export const CAL_USERNAME = process.env.NEXT_PUBLIC_CAL_USERNAME ?? "";

/** Cal.com changes do not trigger a rebuild, so pages using them refresh this often. */
export const CAL_REVALIDATE_SECONDS = 300;

type CalApiEventType = {
  slug: string;
  title: string;
  description?: string | null;
  lengthInMinutes: number;
  price?: number | null;
  currency?: string | null;
  hidden?: boolean;
  locations?: { type: string; address?: string; public?: boolean }[];
};

type CalApiEvent = {
  slug: string;
  title: string;
  description?: string | null;
  startTime: string;
  endTime: string;
  timeZone: string;
  price?: number | null;
  currency?: string | null;
  capacity?: number | null;
  confirmedCount?: number | null;
  hidden?: boolean;
  visibility?: string;
  status?: string;
  locations?: { label?: string | null; type?: string; address?: string | null; price?: number | null }[] | null;
};

function categoryFor(prefix: string): CalBookingCategoryId {
  if (/^life coaching|^coaching/i.test(prefix)) return "coaching";
  if (/^tarot/i.test(prefix)) return "tarot";
  if (/^reiki/i.test(prefix)) return "reiki";
  return "combined";
}

/** "Workshop — Full moon circle" → ["Workshop", "Full moon circle"]. */
function splitTitle(title: string): [string, string] {
  const match = title.match(/^(.+?)\s*[—–:-]\s+(.+)$/);
  return match ? [match[1].trim(), match[2].trim()] : [title.trim(), ""];
}

/** Pulls the "Price: £55" line out of a description and drops the "Cancellation:" line. */
function readDescription(description: string | null | undefined) {
  let listedPrice: number | null = null;
  const text = (description ?? "")
    .replace(/^\s*price:\s*£\s*([\d.]+)\s*$/gim, (_line, amount: string) => {
      listedPrice = Number(amount);
      return "";
    })
    .replace(/^\s*cancellation:.*$/gim, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { text, listedPrice: listedPrice as number | null };
}

function prices(eventType: CalApiEventType, listedPrice: number | null) {
  const charged = (eventType.price ?? 0) / 100;
  const priceGbp = listedPrice ?? charged;
  const depositGbp = charged > 0 && charged < priceGbp ? charged : null;
  return { priceGbp, depositGbp };
}

function addressOf(eventType: CalApiEventType) {
  return eventType.locations?.find((location) => location.type === "address" && location.address)?.address ?? null;
}

function toSession(eventType: CalApiEventType): CalBookingEvent {
  const [prefix] = splitTitle(eventType.title);
  const { text, listedPrice } = readDescription(eventType.description);
  return {
    slug: eventType.slug,
    title: eventType.title,
    category: categoryFor(prefix),
    lengthInMinutes: eventType.lengthInMinutes,
    ...prices(eventType, listedPrice),
    description: text,
    location: addressOf(eventType) ? "inPerson" : "video",
  };
}

/** Slugs in the order Cara set in Cal.com, read from her public booking page. */
async function readProfileOrder(): Promise<string[]> {
  try {
    const response = await fetch(`https://cal.com/${CAL_USERNAME}`, { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) return [];
    const html = await response.text();
    const pattern = new RegExp(`/${CAL_USERNAME}/([a-z0-9-]+)`, "gi");
    return [...new Set([...html.matchAll(pattern)].map((match) => match[1].toLowerCase()))];
  } catch {
    return [];
  }
}

async function fetchEventTypes(): Promise<CalApiEventType[]> {
  const response = await fetch(`https://api.cal.com/v2/event-types?username=${encodeURIComponent(CAL_USERNAME)}`, {
    headers: { "cal-api-version": "2024-06-14" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Cal.com event types responded ${response.status}`);
  const body = (await response.json()) as { data?: CalApiEventType[] };
  return body.data ?? [];
}

function toEvent(event: CalApiEvent): CalEvent {
  const prices = [event.price, ...(event.locations ?? []).map((location) => location.price)].filter(
    (price): price is number => typeof price === "number" && price > 0,
  );
  const venue = event.locations?.find((location) => location.address || location.label);
  const location =
    venue?.address ?? venue?.label ?? (event.locations?.some((l) => l.type === "link" || l.type === "integration") ? "Online" : null);
  return {
    slug: event.slug,
    title: event.title,
    description: (event.description ?? "").trim(),
    startTime: event.startTime,
    endTime: event.endTime,
    timeZone: event.timeZone,
    priceGbp: prices.length ? Math.min(...prices) / 100 : 0,
    location,
    placesLeft: event.capacity ? Math.max(0, event.capacity - (event.confirmedCount ?? 0)) : null,
    url: `https://cal.com/${event.slug}`,
  };
}

/** Published, public, upcoming Cal.com Events, soonest first (empty without CAL_API_KEY). */
async function fetchEvents(): Promise<CalEvent[]> {
  const apiKey = process.env.CAL_API_KEY;
  if (!apiKey) return [];
  const response = await fetch("https://api.cal.com/v2/events?status=upcoming&limit=50", {
    headers: { Authorization: `Bearer ${apiKey}`, "cal-api-version": "2026-05-01" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    // Cal.com keys last a year at most. An expired or deleted key must not stop the
    // sessions from updating, so events just hide until a new CAL_API_KEY is set.
    console.warn(
      response.status === 401 || response.status === 403
        ? "Cal.com events: CAL_API_KEY was refused (expired or deleted?). Create a new key in Cal.com → Settings → Security."
        : `Cal.com events responded ${response.status}`,
    );
    return [];
  }
  const body = (await response.json()) as { data?: CalApiEvent[] };
  return (body.data ?? [])
    .filter((event) => event.status === "published" && !event.hidden && event.visibility !== "UNLISTED")
    .map(toEvent)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

export type CalBookingData = { sessions: CalBookingEvent[]; events: CalEvent[] };

/**
 * All visible sessions (in Cal.com order) and upcoming events (soonest first).
 * Outside a build, errors are thrown so ISR keeps serving the last good page.
 */
export async function getCalBookingData(): Promise<CalBookingData> {
  if (!CAL_USERNAME) return { sessions: [], events: [] };

  let eventTypes: CalApiEventType[];
  let order: string[];
  let events: CalEvent[];
  try {
    [eventTypes, order, events] = await Promise.all([fetchEventTypes(), readProfileOrder(), fetchEvents()]);
  } catch (error) {
    if (process.env.NEXT_PHASE === "phase-production-build") {
      console.warn(`Could not load from Cal.com: ${(error as Error).message}`);
      return { sessions: [], events: [] };
    }
    throw error;
  }

  const rank = (slug: string) => {
    const index = order.indexOf(slug.toLowerCase());
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  const sessions = eventTypes
    .filter((eventType) => !eventType.hidden)
    .sort((a, b) => rank(a.slug) - rank(b.slug))
    .map(toSession);
  return { sessions, events };
}
