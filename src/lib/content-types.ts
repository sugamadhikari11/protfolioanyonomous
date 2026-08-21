export type EdgeCard = { title: string; body: string }
export type CareerLeft = { title: string; sub: string }
export type SocialLink = { label: string; href: string }

export type GalleryImage = {
  id: string
  title: string
  driveFileId: string
  url: string
  uploadedAt: string
}

export type GalleryCategory = {
  id: string
  slug: string
  title: string
  tag: string
  tools: string
  blurb: string
  face: string
  coverUrl?: string
  driveFolderId?: string
  images: GalleryImage[]
}

export type NavLinkId = 'about' | 'edge' | 'career' | 'gallery' | 'contact'

export type SiteContent = {
  meta: {
    title: string
    description: string
  }
  visibility: {
    showLanding: boolean
    showAbout: boolean
    showEdge: boolean
    showCareer: boolean
    showGallery: boolean
    showContact: boolean
    showFooter: boolean
    showCharacter: boolean
    showNav: boolean
  }
  nav: {
    brand: string
    about: string
    edge: string
    career: string
    gallery: string
    contact: string
  }
  lock: {
    kicker: string
    title: string
    copy: string
    placeholder: string
    hint: string
    unlockLabel: string
  }
  landing: {
    kicker: string
    nameLine1: string
    nameLine2: string
    role: string
    subtitle: string
  }
  about: { heading: string; body: string }
  edge: {
    titleLeft: string
    titleAccent: string
    cards: EdgeCard[]
  }
  career: {
    title: string
    titleAccent: string
    left: CareerLeft[]
    years: string[]
    right: string[]
  }
  gallery: {
    heading: string
    headingAccent: string
    subheading: string
    toolsLabel: string
    viewAllLabel: string
    indexEyebrow: string
    indexLede: string
    backToDesk: string
    backToFolders: string
    emptyFolder: string
    categories: GalleryCategory[]
  }
  contact: {
    eyebrow: string
    heading: string
    lede: string
    email: string
    socials: SocialLink[]
  }
  footer: { name: string; tag: string }
}
