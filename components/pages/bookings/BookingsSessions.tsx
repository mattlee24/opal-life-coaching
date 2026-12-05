"use client";

import { getCalApi } from "@calcom/embed-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
  formatGbp,
  groupBookingSessions,
  sessionFormat,
  sessionKind,
  type CalBookingCategoryId,
  type CalBookingEvent,
  type CalBookingGroup,
} from "@/lib/cal-booking-events";
import { cn } from "@/lib/cn";
import type { ServiceSlug } from "@/lib/cms-types";

const CAL_USERNAME = process.env.NEXT_PUBLIC_CAL_USERNAME ?? "";

type Show = "all" | "online" | "inPerson";

const showOptions: { id: Show; label: string }[] = [
  { id: "all", label: "Everything" },
  { id: "online", label: "Online" },
  { id: "inPerson", label: "In person" },
];

const kindLabels = { online: "Online", inPerson: "In person", group: "Group" } as const;

/** Colours for Cal.com's booking popup, matched to the site. */
const calUi = {
  theme: "light" as const,
  cssVarsPerTheme: {
    light: {
      "cal-brand": "#9580f5",
      "cal-brand-emphasis": "#7d68e8",
      "cal-brand-text": "#ffffff",
      "cal-text-emphasis": "#1c30a3",
      "cal-text": "#2a2840",
      "cal-text-muted": "#5c5878",
      "cal-bg-subtle": "#faf8ff",
      "cal-bg-muted": "#f6faf7",
      radius: "14px",
    },
    dark: {},
  },
};

export type BookingsSessionsProps = {
  sessions: CalBookingEvent[];
  /** Service slugs in the order set in the admin; groups follow it. */
  serviceOrder: ServiceSlug[];
};

/** "Online, Phone/Zoom, messaging or in person". */
function formatsSummary(sessions: CalBookingEvent[]) {
  const formats = [...new Set(sessions.map(sessionFormat))].map((format, index) =>
    index === 0 || /[A-Z].*\//.test(format) ? format : format.toLowerCase(),
  );
  if (formats.length < 2) return formats.join("");
  return `${formats.slice(0, -1).join(", ")} or ${formats.at(-1)}`;
}

function fromPrice(sessions: CalBookingEvent[]) {
  const prices = sessions.map((session) => session.priceGbp).filter((price) => price > 0);
  return prices.length ? `from ${formatGbp(Math.min(...prices))}` : null;
}

function SessionRow({ session, onBook }: { session: CalBookingEvent; onBook: (slug: string) => void }) {
  const kind = sessionKind(session);
  return (
    <li>
      <button type="button" className="bk-session" onClick={() => onBook(session.slug)}>
        <span className="bk-session__kind">
          <span className={cn("bk-chip", `bk-chip--${kind === "inPerson" ? "in-person" : kind}`)}>
            {kindLabels[kind]}
            {session.depositGbp ? (
              <span className="bk-chip__deposit"> · {formatGbp(session.depositGbp)} deposit</span>
            ) : null}
          </span>
        </span>
        <span className="bk-session__name">
          <span className="bk-session__title">
            {sessionFormat(session)} <span className="bk-session__length">· {session.lengthInMinutes} min</span>
          </span>
          {session.description ? <span className="bk-session__desc">{session.description}</span> : null}
        </span>
        <span className="bk-session__deposit">
          {session.depositGbp ? `${formatGbp(session.depositGbp)} deposit` : null}
        </span>
        <span className="bk-session__price">{formatGbp(session.priceGbp)}</span>
        <span className="bk-session__book">
          Book <span aria-hidden="true">→</span>
          <span className="sr-only">: {session.title}</span>
        </span>
      </button>
    </li>
  );
}

function ServiceItem({
  group,
  sessions,
  open,
  onToggle,
  onBook,
}: {
  group: CalBookingGroup;
  sessions: CalBookingEvent[];
  open: boolean;
  onToggle: (id: CalBookingCategoryId) => void;
  onBook: (slug: string) => void;
}) {
  const listId = useId();
  const summary = [formatsSummary(group.events), fromPrice(group.events)].filter(Boolean).join(" · ");
  const meta = [`${sessions.length} session${sessions.length === 1 ? "" : "s"}`, fromPrice(sessions)]
    .filter(Boolean)
    .join(" · ");

  return (
    <section id={`bookings-${group.id}`} className={cn("bk-service", open && "bk-service--open")}>
      <h3 className="bk-service__heading">
        <button
          type="button"
          className="bk-service__toggle"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => onToggle(group.id)}
        >
          <Image src={group.icon} alt="" width={48} height={48} className="bk-service__icon" />
          <span className="bk-service__titles">
            <span className="bk-service__name">{group.label}</span>
            <span className="bk-service__summary">{open ? group.blurb : summary}</span>
            <span className="bk-service__meta">{meta}</span>
          </span>
          <span className="bk-service__count">
            {sessions.length} session{sessions.length === 1 ? "" : "s"}
          </span>
          <span className="bk-service__icon-btn" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 14 14">
              <path d={open ? "M3 7h8" : "M3 7h8M7 3v8"} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </span>
        </button>
      </h3>
      <div id={listId} className="bk-service__panel" hidden={!open}>
        {sessions.length ? (
          <ul className="bk-service__list">
            {sessions.map((session) => (
              <SessionRow key={session.slug} session={session} onBook={onBook} />
            ))}
          </ul>
        ) : (
          <p className="bk-service__none">No sessions of this kind just now — try “Everything”.</p>
        )}
      </div>
    </section>
  );
}

/** "Sessions & prices": Cal.com Links grouped by service, booked in Cal.com's popup. */
export function BookingsSessions({ sessions, serviceOrder }: BookingsSessionsProps) {
  const groups = useMemo(
    () => groupBookingSessions(sessions, serviceOrder).filter((group) => group.events.length > 0),
    [sessions, serviceOrder],
  );
  const [show, setShow] = useState<Show>("all");
  const [open, setOpen] = useState<Set<CalBookingCategoryId>>(() => new Set(groups[0] ? [groups[0].id] : []));

  const toggle = useCallback((id: CalBookingCategoryId) => {
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!CAL_USERNAME) return;
    void getCalApi().then((cal) => cal("ui", calUi));
  }, []);

  const book = useCallback((slug: string) => {
    void getCalApi().then((cal) =>
      cal("modal", { calLink: `${CAL_USERNAME}/${slug}`, config: { layout: "month_view", theme: "light" } }),
    );
  }, []);

  // /bookings#bookings-tarot opens and scrolls to that service; #book-<slug> also opens the booking popup.
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    const slug = hash.startsWith("book-") ? hash.slice("book-".length) : null;
    const group = slug
      ? groups.find((candidate) => candidate.events.some((session) => session.slug === slug))
      : groups.find((candidate) => `bookings-${candidate.id}` === hash);
    if (!group) return;
    const timer = window.setTimeout(() => {
      setOpen((current) => new Set(current).add(group.id));
      document.getElementById(`bookings-${group.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (slug && CAL_USERNAME) book(slug);
    }, 300);
    return () => window.clearTimeout(timer);
    // Runs once on load; the data is static for the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section id="bookings-grid" className="bk-sessions" aria-labelledby="bookings-sessions-title">
      <div className="bk-wrap bk-sessions__layout">
        <div className="bk-sessions__intro">
          <p className="bk-eyebrow">One-to-one sessions</p>
          <h2 id="bookings-sessions-title" className="bk-heading">
            Sessions &amp; prices
            <span className="bk-script">find what fits you</span>
          </h2>
          <p className="bk-lead">
            Open a service to see its sessions, prices and lengths, then pick a time that suits you.
          </p>
          <div className="bk-show">
            <p className="bk-show__label" id="bookings-show-label">
              Show
            </p>
            <div className="bk-show__options" role="group" aria-labelledby="bookings-show-label">
              {showOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={show === option.id}
                  className={cn("bk-pill", show === option.id && "bk-pill--active")}
                  onClick={() => setShow(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <aside className="bk-policy" aria-labelledby="bookings-policy-title">
            <p className="bk-policy__title" id="bookings-policy-title">
              Payment &amp; cancellations
            </p>
            <ul className="bk-policy__list">
              <li>Sessions are paid in full when you book.</li>
              <li>
                Cancel at least <strong>7 days</strong> before for a <strong>full refund</strong>.
              </li>
              <li>
                Cancel within 7 days for a <strong>50% refund</strong>.
              </li>
            </ul>
          </aside>
        </div>

        <div className="bk-sessions__list">
          {!CAL_USERNAME ? (
            <p className="bk-service__none" role="status">
              Live booking will appear here once <code>NEXT_PUBLIC_CAL_USERNAME</code> is configured.
            </p>
          ) : groups.length ? (
            groups.map((group) => (
              <ServiceItem
                key={group.id}
                group={group}
                sessions={group.events.filter(
                  (session) => show === "all" || (show === "inPerson") === (session.location === "inPerson"),
                )}
                open={open.has(group.id)}
                onToggle={toggle}
                onBook={book}
              />
            ))
          ) : (
            <p className="bk-service__none">
              Sessions are being updated. <Link href="/contact">Get in touch</Link> to book in the meantime.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
