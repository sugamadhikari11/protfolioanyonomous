import type { SiteContent } from './content-types'

export type {
  EdgeCard,
  CareerLeft,
  SocialLink,
  GalleryImage,
  GalleryCategory,
  NavLinkId,
  SiteContent,
} from './content-types'

export const DEFAULT_CONTENT: SiteContent = {
  meta: {
    title: 'Saroj Khanal — Trader',
    description:
      'Anonymous trader and business student. Markets, discipline, and quiet conviction.',
  },
  visibility: {
    showLanding: true,
    showAbout: true,
    showEdge: true,
    showCareer: true,
    showGallery: true,
    showContact: true,
    showFooter: true,
    showCharacter: true,
    showNav: true,
  },
  nav: {
    brand: 'SK',
    about: 'About',
    edge: 'Edge',
    career: 'Path',
    gallery: 'Gallery',
    contact: 'Contact',
  },
  lock: {
    kicker: 'Restricted desk',
    title: 'Identity sealed.',
    copy:
      'Enter the public cipher for the portfolio, or the admin cipher for the desk console.',
    placeholder: 'Enter cipher',
    hint: 'Two keys · public desk · admin console',
    unlockLabel: 'Unlock',
  },
  landing: {
    kicker: 'Anonymous desk',
    nameLine1: 'SAROJ',
    nameLine2: 'KHANAL',
    role: 'TRADER',
    subtitle: 'Business Student',
  },
  about: {
    heading: 'About',
    body: '',
  },
  edge: {
    titleLeft: 'THE',
    titleAccent: 'EDGE',
    cards: [],
  },
  career: {
    title: 'Path &',
    titleAccent: 'discipline',
    left: [],
    years: [],
    right: [],
  },
  gallery: {
    heading: 'Desk',
    headingAccent: 'gallery',
    subheading: 'Browse categories — open a folder for the full set.',
    toolsLabel: 'Focus',
    viewAllLabel: 'View all folders',
    indexEyebrow: 'Folders',
    indexLede: 'Open a category to view every image in that folder.',
    backToDesk: '← Desk',
    backToFolders: '← All folders',
    emptyFolder: 'No images in this folder yet. Upload from the admin desk.',
    categories: [],
  },
  contact: {
    eyebrow: 'Contact',
    heading: 'Signal, not noise.',
    lede: '',
    email: '',
    socials: [],
  },
  footer: {
    name: 'Saroj Khanal',
    tag: 'Anonymous · Trader · Student',
  },
}
