/** Company-wide details shared by the header, footer, metadata, and contact form. */
export const site = {
  name: 'DMR Contracting Inc.',
  description:
    'DMR delivers framing, drywall, and finishing at commercial scale — for general contractors, developers, and institutions who can’t afford delays.',
  tagline:
    'Commercial framing, drywall, and finishing for contractors, developers, and institutions nationwide.',
  phone: { display: '661-269-1899', href: 'tel:+16612691899' },
  email: 'office@dmrcontractinginc.com',
  location: 'Los Angeles, CA',
  license: 'DMR Contracting License# 1158674',
  copyright: '© 2026 DMR Commercial Drywall. All rights reserved.',
  quoteFormEndpoint: 'https://formspree.io/f/mgogpewk',
} as const;

export const mainNavigation = [
  { label: 'Home', href: '/' },
  { label: 'Projects', href: '/projects' },
  { label: 'Gallery', href: '/gallery' },
  { label: 'Services', href: '/#services' },
  { label: 'About', href: '/#about' },
  { label: 'Get a Quote', href: '/get-a-quote' },
] as const;

export const footerServices = [
  'Metal Framing',
  'Drywall Installation',
  'Fire-Rated Assemblies',
  'Finishing & Taping',
] as const;

interface OptionalLink {
  label: string;
  /** Leave unset until a real destination exists; the item then renders without a link. */
  href?: string;
}

export const socialLinks: (OptionalLink & { icon: 'instagram' | 'x' | 'facebook' })[] = [
  {
    label: 'Instagram',
    icon: 'instagram',
    href: 'https://www.instagram.com/dmrconstructioninc/',
  },
  { label: 'X', icon: 'x' },
  { label: 'Facebook', icon: 'facebook' },
];

export const legalLinks: OptionalLink[] = [
  { label: 'DMR CrewDeck', href: '/crewdeck' },
  { label: 'Privacy Policy' },
  { label: 'Terms of Service' },
];
