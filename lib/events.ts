import { formatGbp, type CalEvent } from "@/lib/cal-booking-events";

const ukDate = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", ...options });
export const eventDayFormat = ukDate({ day: "numeric" });
export const eventMonthFormat = ukDate({ month: "short" });
const weekdayFormat = ukDate({ weekday: "long" });
const longFormat = ukDate({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
const timeFormat = ukDate({ hour: "numeric", minute: "2-digit", hour12: true });
const dayKey = ukDate({ year: "numeric", month: "2-digit", day: "2-digit" });

/** "10:00 am" → "10am", "2:30 pm" → "2:30pm". */
function shortTime(date: Date) {
  return timeFormat.format(date).replace(":00", "").replace(/\s/g, "").toLowerCase();
}

/** "Saturday, 5 December 2026", in UK time. */
export function eventDay(event: Pick<CalEvent, "startTime">) {
  return longFormat.format(new Date(event.startTime));
}

/** "Saturday", in UK time. */
export function eventWeekday(event: Pick<CalEvent, "startTime">) {
  return weekdayFormat.format(new Date(event.startTime));
}

/** "10am – 4pm", or "Sat 5 Dec 10am – Sun 6 Dec 4pm" style when it runs over days. */
export function eventTimes(event: Pick<CalEvent, "startTime" | "endTime">) {
  const start = new Date(event.startTime);
  const end = new Date(event.endTime);
  if (dayKey.format(start) === dayKey.format(end)) return `${shortTime(start)} – ${shortTime(end)}`;
  return `${shortTime(start)} – ${longFormat.format(end)}, ${shortTime(end)}`;
}

/** "Free" or "£25", plus how many places are left when Cal.com has a capacity. */
export function eventPriceLabel(event: Pick<CalEvent, "priceGbp" | "placesLeft">) {
  const price = formatGbp(event.priceGbp);
  if (event.placesLeft === null) return price;
  return event.placesLeft === 0 ? `${price} · Fully booked` : `${price} · ${event.placesLeft} places left`;
}

/** Contact page link that carries the event's details into the enquiry form. */
export function eventEnquireHref(event: CalEvent) {
  const query = new URLSearchParams({ event: event.title, when: eventDay(event), time: eventTimes(event) });
  if (event.location) query.set("location", event.location);
  return `/contact?${query.toString()}#contact-form`;
}
