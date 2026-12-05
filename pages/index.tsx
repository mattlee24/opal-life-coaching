import type { GetStaticProps } from "next";
import { Hero } from "@/components/sections/Hero";
import { Contact } from "@/components/sections/Contact";
import { Faqs } from "@/components/sections/Faqs";
import { MeetCara } from "@/components/sections/MeetCara";
import { Services } from "@/components/sections/Services";
import { SocialFollow } from "@/components/sections/SocialFollow";
import { Testimonials } from "@/components/sections/Testimonials";
import { UpcomingEvents } from "@/components/sections/UpcomingEvents";
import { Values } from "@/components/sections/Values";
import { SeoHead } from "@/components/layout/SeoHead";
import { CAL_REVALIDATE_SECONDS } from "@/lib/cal";
import { getHomePageProps, type HomePageProps } from "@/lib/cms";

export default function HomePage({ home, contact, faqs, events }: HomePageProps) {
  return (
    <>
      <SeoHead title={home.seo.title} description={home.seo.description} path="/" />
      <Hero content={home.hero} />
      <Services content={home.servicesSection} eventsTeaser={home.eventsSection.teaserText} />
      <MeetCara content={home.meetCara} />
      <UpcomingEvents content={home.eventsSection} events={events} />
      <SocialFollow content={home.socialSection} />
      <Testimonials content={home.testimonialsSection} />
      <Contact content={contact} />
      <Faqs content={contact.faqsSection} faqs={faqs} />
    </>
  );
}

export const getStaticProps: GetStaticProps<HomePageProps> = async () => ({
  props: await getHomePageProps(),
  revalidate: CAL_REVALIDATE_SECONDS,
});
