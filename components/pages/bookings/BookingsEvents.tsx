"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatGbp, type CalEvent } from "@/lib/cal-booking-events";
import { cn } from "@/lib/cn";
import { eventDayFormat, eventEnquireHref, eventMonthFormat, eventTimes, eventWeekday } from "@/lib/events";
import { DecorativeImage } from "@/components/ui/DecorativeImage";
import { OpalSep } from "@/components/ui/OpalSep";

function EventCard({ event }: { event: CalEvent }) {
  const date = new Date(event.startTime);
  const online = event.location === "Online";
  const fullyBooked = event.placesLeft === 0;
  const free = event.priceGbp <= 0;
  const priceLine = [
    free ? "Free" : formatGbp(event.priceGbp),
    event.placesLeft === null ? null : fullyBooked ? "Fully booked" : `${event.placesLeft} places left`,
  ]
    .filter(Boolean)
    .join(" · ");
  const when = [eventWeekday(event), eventTimes(event), event.location].filter(Boolean).join(" · ");

  return (
    <article className="bk-event">
      <div className="bk-event__top">
        <time dateTime={event.startTime} className="bk-event__date">
          <span className="bk-event__day">{eventDayFormat.format(date)}</span>
          <span className="bk-event__month">{eventMonthFormat.format(date)}</span>
        </time>
        <span className={cn("bk-chip", online ? "bk-chip--online" : "bk-chip--in-person")}>
          {online ? "Online" : "In person"}
        </span>
      </div>
      <div className="bk-event__heading">
        <p className={cn("bk-event__price", free && "bk-event__price--free")}>{priceLine}</p>
        <h3 className="bk-event__title">{event.title}</h3>
        <p className="bk-event__when">{when}</p>
      </div>
      <p className="bk-event__desc">{event.description}</p>
      <div className="bk-event__actions">
        <a href={event.url} target="_blank" rel="noopener noreferrer" className="bk-btn bk-btn--solid">
          {fullyBooked ? "Join the waitlist" : "Book your place"}
        </a>
        <Link href={eventEnquireHref(event)} className="bk-btn bk-btn--outline" aria-label={`Ask about ${event.title}`}>
          Ask
        </Link>
      </div>
    </article>
  );
}

function Arrow({ direction }: { direction: "prev" | "next" }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path
        d={direction === "prev" ? "M12 7H2M6 3L2 7l4 4" : "M2 7h10M8 3l4 4-4 4"}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** "Events & workshops" band: Cal.com Events as cards that scroll sideways when there are more than fit. */
export function BookingsEvents({ events }: { events: CalEvent[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScroll, setCanScroll] = useState({ prev: false, next: false });
  const [active, setActive] = useState(0);

  const update = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    setCanScroll({ prev: track.scrollLeft > 4, next: !atEnd });
    const cards = Array.from(track.children) as HTMLElement[];
    const start = cards[0]?.offsetLeft ?? 0;
    let index = 0;
    cards.forEach((card, i) => {
      if (card.offsetLeft - start <= track.scrollLeft + 8) index = i;
    });
    setActive(atEnd ? cards.length - 1 : index);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const frame = requestAnimationFrame(update);
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update, events.length]);

  const scrollBy = (direction: 1 | -1) => {
    const track = trackRef.current;
    const card = track?.firstElementChild as HTMLElement | null;
    if (!track || !card) return;
    track.scrollBy({ left: direction * (card.offsetWidth + 24), behavior: "smooth" });
  };

  const scrollToCard = (index: number) => {
    const track = trackRef.current;
    const cards = track ? (Array.from(track.children) as HTMLElement[]) : [];
    if (!track || !cards[index]) return;
    track.scrollTo({ left: cards[index].offsetLeft - cards[0].offsetLeft, behavior: "smooth" });
  };

  const showArrows = canScroll.prev || canScroll.next;

  return (
    <section id="bookings-events" className="bk-events" aria-labelledby="bookings-events-title">
      <OpalSep wide center className="bk-events__sep" />
      <DecorativeImage src="/assets/sprig-fern.svg" width={48} height={96} className="bk-events__sprig" />
      <DecorativeImage src="/assets/nature-leaf-opal.svg" width={80} height={80} className="bk-events__leaf" />

      <div className="bk-wrap">
        <div className="bk-events__head">
          <h2 id="bookings-events-title" className="bk-heading">
            Events &amp; workshops
            <span className="bk-script">come as you are</span>
          </h2>
          {showArrows ? (
            <div className="bk-events__arrows">
              <button
                type="button"
                className="bk-arrow"
                onClick={() => scrollBy(-1)}
                disabled={!canScroll.prev}
                aria-label="Previous events"
              >
                <Arrow direction="prev" />
              </button>
              <button
                type="button"
                className="bk-arrow bk-arrow--solid"
                onClick={() => scrollBy(1)}
                disabled={!canScroll.next}
                aria-label="More events"
              >
                <Arrow direction="next" />
              </button>
            </div>
          ) : null}
        </div>

        {events.length ? (
          <div ref={trackRef} className="bk-events__track">
            {events.map((event) => (
              <EventCard key={event.slug} event={event} />
            ))}
          </div>
        ) : null}
        {events.length > 0 && showArrows ? (
          <div className="bk-events__dots">
            {events.map((event, index) => (
              <button
                key={event.slug}
                type="button"
                className={cn("bk-dot", index === active && "bk-dot--active")}
                aria-label={`Show ${event.title}`}
                aria-current={index === active ? "true" : undefined}
                onClick={() => scrollToCard(index)}
              />
            ))}
          </div>
        ) : null}
        {events.length ? null : (
          <p className="bk-events__empty">
            No dates booked in just now. New events are added regularly, so{" "}
            <Link href="/contact">get in touch</Link> to hear about the next one.
          </p>
        )}
      </div>
    </section>
  );
}
