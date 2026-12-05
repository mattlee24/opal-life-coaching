/**
 * Client-safe types and helpers for the sessions and events that come from Cal.com.
 * (Fetching lives in lib/cal.ts.) Sessions are Cal.com "Links" (event types); events are
 * Cal.com "Events". Title, description, price, order and visibility are all managed there.
 */
import type { ServiceSlug } from "@/lib/cms-types";

export type CalBookingCategoryId = "coaching" | "tarot" | "reiki" | "combined";

/** A bookable session card, from one Cal.com event type. */
export type CalBookingEvent = {
  slug: string;
  title: string;
  category: CalBookingCategoryId;
  lengthInMinutes: number;
  /** The full price shown on the card (the "Price: £…" line in Cal.com, or the Cal.com price). */
  priceGbp: number;
  /** What Cal.com takes when booking, when that is less than the full price (in-person deposits). */
  depositGbp: number | null;
  description: string;
  location: "video" | "inPerson";
};

/** A one-off event from Cal.com Events (fixed date, RSVP page at cal.com/{slug}). */
export type CalEvent = {
  slug: string;
  title: string;
  description: string;
  /** ISO date-times. */
  startTime: string;
  endTime: string;
  timeZone: string;
  /** Lowest ticket price across its locations; 0 when free. */
  priceGbp: number;
  /** e.g. the venue address, or "Online". */
  location: string | null;
  /** Places left, when a capacity is set. */
  placesLeft: number | null;
  /** The public page where people register or pay. */
  url: string;
};

export type CalBookingCategory = {
  id: CalBookingCategoryId;
  label: string;
  icon: string;
  /** One line under the service name on the bookings page. */
  blurb: string;
};

const categoryDetails: Record<CalBookingCategoryId, Omit<CalBookingCategory, "id">> = {
  coaching: {
    label: "Life Coaching",
    icon: "/assets/svc-icon-coaching.png",
    blurb: "Untangle what feels heavy and take steps that feel right.",
  },
  tarot: {
    label: "Tarot Readings",
    icon: "/assets/svc-icon-tarot.png",
    blurb: "Thoughtful readings for reflection and a fresh perspective.",
  },
  reiki: {
    label: "Reiki Healing",
    icon: "/assets/svc-icon-reiki.png",
    blurb: "Gentle energy healing to restore balance and ease tension.",
  },
  combined: {
    label: "Combined Sessions",
    icon: "/assets/svc-icon-combined.png",
    blurb: "Coaching, tarot and Reiki in one session, shaped around you.",
  },
};

/**
 * Groups follow the order of the Services collection (drag to reorder in the admin),
 * with combined sessions last. Sessions keep their Cal.com order within a group.
 */
export function groupBookingSessions(sessions: CalBookingEvent[], serviceOrder: ServiceSlug[]) {
  const order: CalBookingCategoryId[] = [
    ...serviceOrder,
    ...(["coaching", "tarot", "reiki"] as const).filter((slug) => !serviceOrder.includes(slug)),
    "combined",
  ];
  return order.map((id) => ({
    id,
    ...categoryDetails[id],
    events: sessions.filter((session) => session.category === id),
  }));
}

export type CalBookingGroup = ReturnType<typeof groupBookingSessions>[number];

/** "£40", "£27.50", or "Free". */
export function formatGbp(amount: number) {
  if (amount <= 0) return "Free";
  return `£${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
}

/** "Tarot — Phone/Zoom (60 min)" → "Phone/Zoom": the service heading already names the service. */
export function sessionFormat(session: Pick<CalBookingEvent, "title">) {
  return session.title
    .replace(/^.+?(?:\s*[—–:]|\s+-)\s+/, "")
    .replace(/\s*\(\d+\s*min\)\s*$/i, "")
    .trim();
}

export type SessionKind = "online" | "inPerson" | "group";

/** The chip on a session row: group sessions, else in person or online. */
export function sessionKind(session: CalBookingEvent): SessionKind {
  if (/group/i.test(sessionFormat(session))) return "group";
  return session.location === "inPerson" ? "inPerson" : "online";
}
