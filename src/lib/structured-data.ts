import { siteConfig } from "@/config/site";
import { socials, venue } from "@/content/contact";

// schema.org descriptions for search engines, printed by components/seo/JsonLd. Only facts that are also on the site belong here.
const { name, edition, url, description, dates, registration } = siteConfig;
const organizer = { "@id": `${url}/#organization` };

export const organization = {
  "@type": "Organization",
  "@id": organizer["@id"],
  name,
  alternateName: ["HACKNITR", "Hack NITR", "NIT Rourkela Hackathon"],
  url,
  logo: `${url}/icon.png`,
  sameAs: socials.filter((s) => s.id !== "web").map((s) => s.href),
};

export const website = {
  "@type": "WebSite",
  "@id": `${url}/#website`,
  name,
  alternateName: [edition, "HACKNITR", "Hack NITR"],
  url,
  description,
  inLanguage: "en-IN",
  publisher: organizer,
};

/** The hackathon itself. */
export const event = {
  "@type": "Event",
  "@id": `${url}/#event`,
  name: edition,
  description,
  url,
  image: `${url}/opengraph-image.jpg`,
  startDate: dates.start,
  endDate: dates.end,
  sameAs: registration.url,
  offers: { "@type": "Offer", url: registration.url, validFrom: registration.opens, availability: "https://schema.org/InStock" },
  eventStatus: "https://schema.org/EventScheduled",
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  location: {
    "@type": "Place",
    name: "National Institute of Technology Rourkela",
    address: { "@type": "PostalAddress", streetAddress: venue.street, addressLocality: "Rourkela", addressRegion: "Odisha", postalCode: "769008", addressCountry: "IN" },
  },
  organizer: { ...organizer, "@type": "Organization", name, url },
};
