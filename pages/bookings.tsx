import type { GetStaticProps } from "next";
import { BookingsPageContent } from "@/components/pages/BookingsPageContent";
import { SeoHead } from "@/components/layout/SeoHead";
import { CAL_REVALIDATE_SECONDS } from "@/lib/cal";
import { getBookingsPageProps, type BookingsPageProps } from "@/lib/cms";

export default function BookingsPage({ layout, sessions, events }: BookingsPageProps) {
  return (
    <>
      <SeoHead
        title="Book a Session — Opal Life Coaching"
        description="Book life coaching, tarot or Reiki sessions with Cara in West Sussex or online."
        path="/bookings"
      />
      <BookingsPageContent
        sessions={sessions}
        events={events}
        serviceOrder={layout.services.map((service) => service.slug)}
      />
    </>
  );
}

// Session cards and events come from Cal.com (lib/cal.ts); the page copy is still in code.
export const getStaticProps: GetStaticProps<BookingsPageProps> = async () => ({
  props: await getBookingsPageProps(),
  revalidate: CAL_REVALIDATE_SECONDS,
});
