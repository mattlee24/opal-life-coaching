import { PageHero } from "@/components/hero/PageHero";
import { BookingsEvents } from "@/components/pages/bookings/BookingsEvents";
import { BookingsSessions } from "@/components/pages/bookings/BookingsSessions";
import type { CalBookingEvent, CalEvent } from "@/lib/cal-booking-events";
import type { ServiceSlug } from "@/lib/cms-types";

export type BookingsPageContentProps = {
  sessions: CalBookingEvent[];
  events: CalEvent[];
  serviceOrder: ServiceSlug[];
};

export function BookingsPageContent({ sessions, events, serviceOrder }: BookingsPageContentProps) {
  return (
    <div className={"inner-page"}>
      <PageHero
        title="Choose your session"
        script="at a time that suits you"
        lead="View live availability and book directly below. Prefer a conversation first? You can always enquire before you commit."
        trust={[
          "Reply within 24 hours",
          "All services available",
          "Discovery call free",
        ]}
        primaryCta={{ href: "#bookings-grid", label: "View availability" }}
        secondaryCta={{ href: "/contact", label: "Enquire first" }}
        tone="opal"
      />

      <div id="page-content">
        <BookingsEvents events={events} />
        <BookingsSessions sessions={sessions} serviceOrder={serviceOrder} />
      </div>
    </div>
  );
}
