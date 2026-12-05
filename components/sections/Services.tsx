"use client";

import Link from "next/link";
import { OpalSep } from "@/components/ui/OpalSep";
import { Reveal } from "@/components/ui/Reveal";
import { SiteImage } from "@/components/ui/SiteImage";
import { cn } from "@/lib/cn";
import { serviceHref, serviceVariant, toHomeServiceCard, type HomePage } from "@/lib/cms-types";

type ServicesProps = {
  content: HomePage["servicesSection"];
  /** Text for the workshops & events tile next to the combination session; hidden when empty. */
  eventsTeaser?: string | null;
};

/** Splits text so a phrase (e.g. "combination session") can be styled as a highlight. */
function highlight(text: string, phrase: RegExp) {
  return text.split(phrase).map((part, i) =>
    phrase.test(part) ? (
      <span key={i} className="hs-highlight">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

function Arrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M2 7h10M8 3l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Services({ content, eventsTeaser }: ServicesProps) {
  const cards = (content.cards ?? []).map(toHomeServiceCard);
  const footerText = [content.footerBefore, content.footerAfter].filter(Boolean).join(" ");
  const teaser = eventsTeaser?.trim();
  const footerLabel = content.footerLink.label.charAt(0).toUpperCase() + content.footerLink.label.slice(1);

  return (
    <section className="hs" id="services" aria-labelledby="services-title">
      <div className="hs-wrap">
        <Reveal className="hs-head">
          <h2 id="services-title" className="hs-heading">
            {content.title}
            <span className="hs-script">{content.script}</span>
          </h2>
          <div className="hs-intro">
            <p className="hs-lead">{content.lead}</p>
            <OpalSep className="hs-sep" />
          </div>
        </Reveal>

        <div className="hs-grid">
          {cards.map((service, index) => (
            <Reveal key={service.slug} delay={index * 100} variant="up" fill className="hs-grid__item">
              <article className={cn("hs-card", serviceVariant(service.slug))}>
                <div className="hs-card__top">
                  <span className="hs-card__icon">
                    {service.icon?.url ? (
                      <SiteImage src={service.icon.url} alt="" width={64} height={64} sizes="64px" />
                    ) : null}
                  </span>
                  {service.tag ? <span className="hs-card__tag">{service.tag}</span> : null}
                </div>
                <h3 className="hs-card__title">
                  <Link href={serviceHref(service.slug)} className="hs-card__link">
                    {service.title}
                  </Link>
                </h3>
                <p className="hs-card__desc">{service.cardDescription}</p>
                <div className="hs-card__actions">
                  <span className="hs-card__more" aria-hidden="true">
                    {content.cardButtonLabel} <Arrow />
                  </span>
                  <Link href={`/bookings#bookings-${service.slug}`} className="hs-btn hs-btn--small">
                    Book<span className="sr-only"> {service.title}</span>
                  </Link>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <div className={cn("hs-extras", !teaser && "hs-extras--single")}>
          <Reveal className="hs-tile">
            <span className="hs-tile__icon">
              <SiteImage src="/assets/svc-icon-combined.png" alt="" width={56} height={37} sizes="56px" />
            </span>
            <div className="hs-tile__body">
              <p className="hs-tile__eyebrow">Combination session</p>
              <p className="hs-tile__text">{highlight(footerText, /(combination session)/i)}</p>
              <div className="hs-tile__actions">
                <Link href="/bookings#bookings-combined" className="hs-btn">
                  Book a combination session
                </Link>
                <Link href={content.footerLink.href} className="hs-textlink">
                  {footerLabel} <Arrow />
                </Link>
              </div>
            </div>
          </Reveal>
          {teaser ? (
            <Reveal className="hs-tile hs-tile--events" delay={100}>
              <span className="hs-tile__icon">
                <SiteImage src="/assets/nature-leaf-opal.svg" alt="" width={44} height={44} sizes="44px" />
              </span>
              <div className="hs-tile__body">
                <p className="hs-tile__eyebrow">Workshops &amp; events</p>
                <p className="hs-tile__text">{highlight(teaser, /(workshops (?:&|and) events)/i)}</p>
                <div className="hs-tile__actions">
                  <Link href="/bookings#bookings-events" className="hs-btn">
                    See upcoming events
                  </Link>
                  <Link href="/contact" className="hs-textlink">
                    Get in touch <Arrow />
                  </Link>
                </div>
              </div>
            </Reveal>
          ) : null}
        </div>
      </div>
    </section>
  );
}
