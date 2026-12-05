import type { GlobalConfig } from "payload";
import { headingFields, iconChoiceField, imageField, linkField, seoField, textListField } from "../fields";
import { revalidateGlobalHooks } from "../hooks/revalidateSite";
import { serviceSlugOptions } from "../collections/Services";

export const HomePage: GlobalConfig = {
  slug: "home-page",
  label: "Home page",
  admin: { group: false /* shown via the custom sidebar (payload/admin/navItems.ts) */ },
  access: { read: () => true },
  hooks: revalidateGlobalHooks,
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Hero",
          name: "hero",
          fields: [
            ...headingFields({ scriptRequired: true }),
            { name: "lead", type: "textarea", required: true },
            linkField("primaryCta", "Primary button"),
            linkField("secondaryCta", "Secondary button"),
            textListField("trust", "Highlights", { singular: "Highlight", plural: "Highlights", maxRows: 4 }),
            imageField("backgroundImage", "Background image", { required: true }),
          ],
        },
        {
          label: "Values",
          fields: [
            {
              name: "values",
              type: "array",
              labels: { singular: "Value", plural: "Values" },
              minRows: 3,
              maxRows: 3,
              fields: [
                iconChoiceField(),
                { name: "title", type: "text", required: true },
                { name: "description", type: "textarea", required: true },
              ],
            },
          ],
        },
        {
          label: "Events",
          name: "eventsSection",
          description:
            "The “Upcoming events” section below Meet Cara, plus the small events box under the service cards. The events themselves are set up in Cal.com (see the Bookings page); the list is hidden when none are coming up.",
          fields: [
            ...headingFields({ scriptRequired: true }),
            { name: "lead", type: "textarea" },
            { name: "buttonLabel", label: "Enquire button label", type: "text", required: true, admin: { description: "e.g. “Enquire now”. Opens the contact form with the event filled in. Each event also gets a Book button." } },
            {
              name: "teaserText",
              label: "Events box text",
              type: "textarea",
              admin: {
                description:
                  "The small box under the service cards, with Get in touch and Book now buttons. Write “workshops & events” anywhere to have it highlighted. Leave empty to hide the box.",
              },
            },
          ],
        },
        {
          label: "Services",
          name: "servicesSection",
          fields: [
            ...headingFields({ scriptRequired: true }),
            { name: "lead", type: "textarea", required: true },
            { name: "cardButtonLabel", label: "Card button label", type: "text", required: true },
            {
              type: "row",
              fields: [
                { name: "footerBefore", label: "Footer text (before link)", type: "text", required: true },
                { name: "footerAfter", label: "Footer text (after link)", type: "text" },
              ],
            },
            linkField("footerLink", "Footer link"),
            {
              name: "cards",
              type: "array",
              labels: { singular: "Card", plural: "Cards" },
              minRows: 3,
              maxRows: 3,
              admin: {
                description:
                  "The three service cards shown here. These are separate from the same service's own page — update both if you want them to match.",
              },
              fields: [
                {
                  name: "slug",
                  label: "Links to page",
                  type: "select",
                  required: true,
                  options: serviceSlugOptions,
                },
                { name: "title", type: "text", required: true },
                { name: "tag", type: "text", required: true, admin: { description: "One-word theme, e.g. “Clarity”." } },
                imageField("icon", "Icon", { required: true }),
                { name: "cardDescription", label: "Card description", type: "textarea", required: true },
              ],
            },
          ],
        },
        {
          label: "Meet Cara",
          name: "meetCara",
          fields: [
            {
              type: "row",
              fields: [
                { name: "greeting", type: "text", required: true, admin: { description: "e.g. “Hi, I'm”" } },
                { name: "name", type: "text", required: true, admin: { description: "Shown in script." } },
              ],
            },
            { name: "body", type: "textarea", required: true },
            textListField("essence", "Approach list", { singular: "Point", plural: "Points", maxRows: 4 }),
            linkField("cta", "Button"),
            { name: "note", type: "text", required: true },
            { name: "badge", label: "Photo badge", type: "text", required: true },
            imageField("portrait", "Portrait", { required: true }),
          ],
        },
        {
          label: "Social",
          name: "socialSection",
          description:
            "The “follow me” section below Meet Cara. The links themselves are set in Site settings → Social links; a card only shows when its link is filled in.",
          fields: [
            ...headingFields({ scriptRequired: true }),
            { name: "lead", type: "textarea", required: true },
            { name: "body", type: "textarea", required: true, admin: { description: "Shown in larger text under the lead." } },
            { name: "followLabel", label: "Card button label", type: "text", required: true, admin: { description: "e.g. “Follow”." } },
            {
              type: "row",
              fields: [
                { name: "facebookCaption", label: "Facebook card text", type: "text" },
                { name: "instagramCaption", label: "Instagram card text", type: "text" },
                { name: "youtubeCaption", label: "YouTube card text", type: "text" },
              ],
            },
            {
              type: "row",
              fields: [
                { name: "emailTitle", label: "Email list card title", type: "text" },
                { name: "emailCaption", label: "Email list card text", type: "text" },
                { name: "emailButtonLabel", label: "Email list button label", type: "text" },
              ],
            },
          ],
        },
        {
          label: "Testimonials",
          name: "testimonialsSection",
          description: "The quotes themselves live in code (lib/testimonials.ts).",
          fields: [
            ...headingFields({ scriptRequired: true }),
            { name: "lead", type: "textarea", required: true },
            { name: "footerText", type: "text", required: true },
            linkField("cta", "Button"),
          ],
        },
        {
          label: "SEO",
          fields: [seoField()],
        },
      ],
    },
  ],
};
