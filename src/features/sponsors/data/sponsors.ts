export type SponsorTier = 'title' | 'platinum' | 'gold' | 'silver' | 'partner';

export type BillboardDepth = 'foreground' | 'midground' | 'distant';

export type LogoGlyph =
  | 'crown'
  | 'bolt'
  | 'prism'
  | 'chip'
  | 'wave'
  | 'star'
  | 'grid'
  | 'diamond';

export interface CityBillboardPlacement {
  /** Left offset in % relative to the 16:9 city stage */
  left: string;
  /** Top offset in % relative to the 16:9 city stage */
  top: string;
  /** Width in % relative to the 16:9 city stage */
  width: string;
  /** Height in % relative to the 16:9 city stage */
  height: string;
  /** 3D facade perspective transform matching the building angle */
  transform?: string;
  /** Scroll parallax depth bucket */
  depth: BillboardDepth;
  /** Orientation hint for typography & logo scaling */
  orientation: 'landscape' | 'portrait' | 'square';
  /** Subtle palm silhouette accent inside billboard matching reference */
  palmSide?: 'left' | 'right' | 'both';
}

export interface SponsorEntry {
  id: string;
  tier: SponsorTier;
  name: string;
  /** Short label shown when no image asset is provided */
  placeholderLabel: string;
  /**
   * Drop a real sponsor logo image path (e.g. "/logos/acme.svg") or URL here.
   * Rendered cleanly with `object-fit: contain` (never distorted).
   */
  logoUrl?: string;
  glyph: LogoGlyph;
  /** Clicking the billboard opens this URL in a new tab */
  websiteUrl?: string;
  tagline: string;
  description?: string;
  placement: CityBillboardPlacement;
}

export interface TierMeta {
  id: SponsorTier;
  title: string;
}

export const HACKNITR_NAV = {
  brandMain: 'HACKNITR',
  brandVersion: '8.0',
  links: [
    { label: 'ABOUT', href: '#city-skyline' },
    { label: 'TRACKS', href: '#tier-title' },
    { label: 'PRIZES', href: '#tier-gold' },
    { label: 'FAQ', href: '#tier-partner' },
  ],
  ctaLabel: 'REGISTER',
  ctaHref: '#become-sponsor',
  contactEmail: 'sponsors@hacknitr.com',
};

export const TIER_METADATA: TierMeta[] = [
  {
    id: 'title',
    title: 'TITLE SPONSORS',
  },
  {
    id: 'platinum',
    title: 'PLATINUM SPONSORS',
  },
  {
    id: 'gold',
    title: 'GOLD SPONSORS',
  },
  {
    id: 'silver',
    title: 'SILVER SPONSORS',
  },
  {
    id: 'partner',
    title: 'COMMUNITY PARTNERS',
  },
];

/**
 * MASTER HACKNITR 8.0 SPONSOR INVENTORY (22 CITY BILLBOARD PLACEMENTS)
 * ---------------------------------------------------------------------------
 * Add `logoUrl: '/logos/your-logo.png'` to any entry to display a real image
 * on both the city skyline billboard and the tier showcase below.
 */
export const SPONSORS: SponsorEntry[] = [
  // =========================================================================
  // TITLE SPONSORS (2 Giant Foreground Hero Billboards)
  // =========================================================================
  {
    id: 'title-01',
    tier: 'title',
    name: 'Title Sponsor 01',
    placeholderLabel: 'TITLE SPONSOR',
    glyph: 'crown',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'Co-Presenting HackNITR 8.0',
    description: 'Flagship waterfront mega-display powering the HackNITR 8.0 main stage and headline track.',
    placement: {
      left: '3.8%',
      top: '44.5%',
      width: '20.4%',
      height: '24.5%',
      transform: 'perspective(900px) rotateY(22deg) skewY(11deg)',
      depth: 'foreground',
      orientation: 'landscape',
      palmSide: 'both',
    },
  },
  {
    id: 'title-02',
    tier: 'title',
    name: 'Title Sponsor 02',
    placeholderLabel: 'TITLE SPONSOR 02',
    glyph: 'bolt',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'Lead Innovation Partner',
    description: 'Commanding the grand eastern boulevard screen across the HackNITR harbor.',
    placement: {
      left: '73.0%',
      top: '53.5%',
      width: '20.6%',
      height: '23.0%',
      transform: 'perspective(900px) rotateY(-21deg) skewY(-8deg)',
      depth: 'foreground',
      orientation: 'landscape',
      palmSide: 'right',
    },
  },

  // =========================================================================
  // PLATINUM SPONSORS (3 Prominent Center Bridge & Rooftop Billboards)
  // =========================================================================
  {
    id: 'platinum-01',
    tier: 'platinum',
    name: 'Platinum Sponsor 01',
    placeholderLabel: 'PLATINUM 01',
    glyph: 'prism',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'Central Bridge Skyline Banner',
    description: 'Spanning the central elevated highway directly beneath the golden sunset horizon.',
    placement: {
      left: '39.1%',
      top: '75.0%',
      width: '15.2%',
      height: '7.8%',
      transform: 'perspective(900px) rotateX(2deg)',
      depth: 'midground',
      orientation: 'landscape',
      palmSide: 'both',
    },
  },
  {
    id: 'platinum-02',
    tier: 'platinum',
    name: 'Platinum Sponsor 02',
    placeholderLabel: 'PLATINUM 02',
    glyph: 'diamond',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'West Marina Rooftop Display',
    description: 'Crowning the upper-left marina hotel overlooking the Vice City bay.',
    placement: {
      left: '8.2%',
      top: '27.2%',
      width: '9.4%',
      height: '13.5%',
      transform: 'perspective(900px) rotateY(22deg) skewY(10deg)',
      depth: 'foreground',
      orientation: 'landscape',
      palmSide: 'left',
    },
  },
  {
    id: 'platinum-03',
    tier: 'platinum',
    name: 'Platinum Sponsor 03',
    placeholderLabel: 'PLATINUM 03',
    glyph: 'chip',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'East Pier Rooftop Marquee',
    description: 'Dominating the far-right harbor rooftop above the palm boulevard.',
    placement: {
      left: '90.6%',
      top: '44.0%',
      width: '8.8%',
      height: '16.5%',
      transform: 'perspective(900px) rotateY(-20deg) skewY(-7deg)',
      depth: 'foreground',
      orientation: 'square',
      palmSide: 'right',
    },
  },

  // =========================================================================
  // GOLD SPONSORS (5 Tall Vertical Towers & Avenue Displays)
  // =========================================================================
  {
    id: 'gold-01',
    tier: 'gold',
    name: 'Gold Sponsor 01',
    placeholderLabel: 'GOLD 01',
    glyph: 'star',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'West Skyscraper Spire',
    description: 'High-altitude vertical display anchoring the western glass tower.',
    placement: {
      left: '23.8%',
      top: '36.0%',
      width: '4.9%',
      height: '20.5%',
      transform: 'perspective(850px) rotateY(14deg) skewY(3deg)',
      depth: 'midground',
      orientation: 'portrait',
      palmSide: 'right',
    },
  },
  {
    id: 'gold-02',
    tier: 'gold',
    name: 'Gold Sponsor 02',
    placeholderLabel: 'GOLD 02',
    glyph: 'wave',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'East Tower High-Rise',
    description: 'Illuminating the towering skyscraper beside the sunset Ferris wheel.',
    placement: {
      left: '76.2%',
      top: '40.0%',
      width: '5.5%',
      height: '16.2%',
      transform: 'perspective(850px) rotateY(-12deg) skewY(-3deg)',
      depth: 'midground',
      orientation: 'portrait',
      palmSide: 'right',
    },
  },
  {
    id: 'gold-03',
    tier: 'gold',
    name: 'Gold Sponsor 03',
    placeholderLabel: 'GOLD 03',
    glyph: 'grid',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'West Avenue Marquee',
    description: 'Prominent street-level boulevard display along the west waterfront.',
    placement: {
      left: '11.4%',
      top: '71.2%',
      width: '9.8%',
      height: '9.6%',
      transform: 'perspective(900px) rotateY(16deg) skewY(5deg)',
      depth: 'foreground',
      orientation: 'landscape',
      palmSide: 'left',
    },
  },
  {
    id: 'gold-04',
    tier: 'gold',
    name: 'Gold Sponsor 04',
    placeholderLabel: 'GOLD 04',
    glyph: 'bolt',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'East Avenue Marquee',
    description: 'High-visibility street banner welcoming hackers along the east promenade.',
    placement: {
      left: '81.6%',
      top: '77.0%',
      width: '10.2%',
      height: '9.5%',
      transform: 'perspective(900px) rotateY(-16deg) skewY(-4deg)',
      depth: 'foreground',
      orientation: 'landscape',
      palmSide: 'right',
    },
  },
  {
    id: 'gold-05',
    tier: 'gold',
    name: 'Gold Sponsor 05',
    placeholderLabel: 'GOLD 05',
    glyph: 'prism',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'Midtown Vertical Stack',
    description: 'Slender skyscraper tower billboard framing the sunset avenue.',
    placement: {
      left: '33.6%',
      top: '52.0%',
      width: '4.2%',
      height: '15.2%',
      transform: 'perspective(850px) rotateY(12deg)',
      depth: 'midground',
      orientation: 'portrait',
      palmSide: 'left',
    },
  },

  // =========================================================================
  // SILVER SPONSORS (6 Mid-Rise Building Facades)
  // =========================================================================
  {
    id: 'silver-01',
    tier: 'silver',
    name: 'Silver Sponsor 01',
    placeholderLabel: 'SILVER 01',
    glyph: 'chip',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'West Tower Mid Facade',
    description: 'Mid-rise illuminated facade overlooking the western causeway.',
    placement: {
      left: '27.4%',
      top: '57.2%',
      width: '5.5%',
      height: '10.2%',
      transform: 'perspective(850px) rotateY(12deg)',
      depth: 'midground',
      orientation: 'square',
      palmSide: 'right',
    },
  },
  {
    id: 'silver-02',
    tier: 'silver',
    name: 'Silver Sponsor 02',
    placeholderLabel: 'SILVER 02',
    glyph: 'diamond',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'Central Horizon Spire',
    description: 'Positioned near the golden sun horizon in the downtown skyline core.',
    placement: {
      left: '42.4%',
      top: '60.5%',
      width: '4.0%',
      height: '11.2%',
      depth: 'distant',
      orientation: 'portrait',
      palmSide: 'left',
    },
  },
  {
    id: 'silver-03',
    tier: 'silver',
    name: 'Silver Sponsor 03',
    placeholderLabel: 'SILVER 03',
    glyph: 'star',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'Ferris District Spire',
    description: 'Towering neon-edged display right beside the illuminated Ferris wheel.',
    placement: {
      left: '56.4%',
      top: '54.2%',
      width: '4.6%',
      height: '11.2%',
      depth: 'distant',
      orientation: 'portrait',
      palmSide: 'left',
    },
  },
  {
    id: 'silver-04',
    tier: 'silver',
    name: 'Silver Sponsor 04',
    placeholderLabel: 'SILVER 04',
    glyph: 'wave',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'Ferris Promenade Wall',
    description: 'Mid-block digital wall beneath the rotating skyline wheel.',
    placement: {
      left: '68.2%',
      top: '67.5%',
      width: '5.4%',
      height: '11.5%',
      transform: 'perspective(850px) rotateY(-12deg)',
      depth: 'midground',
      orientation: 'square',
      palmSide: 'right',
    },
  },
  {
    id: 'silver-05',
    tier: 'silver',
    name: 'Silver Sponsor 05',
    placeholderLabel: 'SILVER 05',
    glyph: 'grid',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'East Central Tower',
    description: 'Glowing sunset billboard nestled in the downtown east corridor.',
    placement: {
      left: '59.8%',
      top: '68.0%',
      width: '4.5%',
      height: '10.6%',
      depth: 'distant',
      orientation: 'portrait',
      palmSide: 'right',
    },
  },
  {
    id: 'silver-06',
    tier: 'silver',
    name: 'Silver Sponsor 06',
    placeholderLabel: 'SILVER 06',
    glyph: 'crown',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'West Lower Annex',
    description: 'Warm sunset screen integrated into the western plaza wing.',
    placement: {
      left: '27.4%',
      top: '70.5%',
      width: '5.4%',
      height: '8.8%',
      transform: 'perspective(850px) rotateY(12deg)',
      depth: 'midground',
      orientation: 'landscape',
      palmSide: 'left',
    },
  },

  // =========================================================================
  // COMMUNITY PARTNERS (6 Street-Level, Harbor & Bridge Displays)
  // =========================================================================
  {
    id: 'partner-01',
    tier: 'partner',
    name: 'Community Partner 01',
    placeholderLabel: 'PARTNER 01',
    glyph: 'star',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'West Marina Dockside',
    description: 'Street-level display near the moored luxury yacht.',
    placement: {
      left: '6.2%',
      top: '64.2%',
      width: '5.0%',
      height: '11.2%',
      transform: 'perspective(850px) rotateY(14deg)',
      depth: 'foreground',
      orientation: 'portrait',
    },
  },
  {
    id: 'partner-02',
    tier: 'partner',
    name: 'Community Partner 02',
    placeholderLabel: 'PARTNER 02',
    glyph: 'chip',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'Midtown Street Panel',
    description: 'Lower facade community screen along the west causeway.',
    placement: {
      left: '34.4%',
      top: '70.8%',
      width: '4.4%',
      height: '7.5%',
      depth: 'midground',
      orientation: 'landscape',
    },
  },
  {
    id: 'partner-03',
    tier: 'partner',
    name: 'Community Partner 03',
    placeholderLabel: 'PARTNER 03',
    glyph: 'wave',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'Under-Bridge Harbor',
    description: 'Waterfront screen illuminated beneath the central highway span.',
    placement: {
      left: '42.4%',
      top: '85.5%',
      width: '4.9%',
      height: '5.5%',
      depth: 'distant',
      orientation: 'landscape',
    },
  },
  {
    id: 'partner-04',
    tier: 'partner',
    name: 'Community Partner 04',
    placeholderLabel: 'PARTNER 04',
    glyph: 'diamond',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'Downtown Bridge Approach',
    description: 'Warm sunset screen beside the central bridge ramp.',
    placement: {
      left: '55.0%',
      top: '74.2%',
      width: '4.5%',
      height: '7.5%',
      depth: 'distant',
      orientation: 'landscape',
    },
  },
  {
    id: 'partner-05',
    tier: 'partner',
    name: 'Community Partner 05',
    placeholderLabel: 'PARTNER 05',
    glyph: 'grid',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'East Waterfront Promenade',
    description: 'Harbor-level community screen along the eastern palm boardwalk.',
    placement: {
      left: '71.2%',
      top: '83.5%',
      width: '5.5%',
      height: '6.8%',
      depth: 'midground',
      orientation: 'landscape',
    },
  },
  {
    id: 'partner-06',
    tier: 'partner',
    name: 'Community Partner 06',
    placeholderLabel: 'PARTNER 06',
    glyph: 'bolt',
    websiteUrl: 'https://hacknitr.com',
    tagline: 'East Pier Corner',
    description: 'Bright corner billboard greeting visitors at the eastern pier.',
    placement: {
      left: '92.6%',
      top: '82.2%',
      width: '5.4%',
      height: '6.5%',
      transform: 'perspective(850px) rotateY(-14deg)',
      depth: 'foreground',
      orientation: 'landscape',
    },
  },
];

export function getSponsorsByTier(tier: SponsorTier): SponsorEntry[] {
  return SPONSORS.filter((s) => s.tier === tier);
}
