import { promises as fs } from 'fs'
import path from 'path'
import { slugify } from '@/lib/slug'
import { DEFAULT_CONTENT } from '@/lib/content-defaults'
import type { GalleryCategory, SiteContent } from '@/lib/content-types'

export type {
  EdgeCard,
  CareerLeft,
  SocialLink,
  GalleryImage,
  GalleryCategory,
  NavLinkId,
  SiteContent,
} from '@/lib/content-types'

export { DEFAULT_CONTENT } from '@/lib/content-defaults'

const DATA_PATH = path.join(process.cwd(), 'data', 'content.json')

function bool(v: unknown, fallback: boolean) {
  return typeof v === 'boolean' ? v : fallback
}

function str(v: unknown, fallback: string) {
  return typeof v === 'string' ? v : fallback
}

/** Merge stored JSON with defaults so older files keep working. */
export function normalizeContent(
  raw: Partial<SiteContent> & Record<string, unknown>,
): SiteContent {
  const d = DEFAULT_CONTENT
  const galleryRaw = (raw.gallery || {}) as Partial<SiteContent['gallery']> & {
    cards?: Array<{
      id: string
      title: string
      tag: string
      tools: string
      blurb: string
      face: string
      image?: string
    }>
  }

  let categories: GalleryCategory[] = Array.isArray(galleryRaw.categories)
    ? galleryRaw.categories
    : []

  if (!categories.length && Array.isArray(galleryRaw.cards)) {
    categories = galleryRaw.cards.map((c) => ({
      id: c.id,
      slug: slugify(c.title),
      title: c.title,
      tag: c.tag,
      tools: c.tools,
      blurb: c.blurb,
      face: c.face,
      coverUrl: c.image || '',
      images: [],
    }))
  }

  const visibilityRaw = (raw.visibility ||
    {}) as Partial<SiteContent['visibility']>
  const navRaw = (raw.nav || {}) as Partial<SiteContent['nav']>
  const lockRaw = (raw.lock || {}) as Partial<SiteContent['lock']>
  const metaRaw = (raw.meta || {}) as Partial<SiteContent['meta']>
  const landing = { ...d.landing, ...(raw.landing || {}) }
  const about = { ...d.about, ...(raw.about || {}) }
  const edge = {
    ...d.edge,
    ...(raw.edge || {}),
    cards: Array.isArray(raw.edge?.cards) ? raw.edge!.cards : d.edge.cards,
  }
  const career = {
    ...d.career,
    ...(raw.career || {}),
    left: Array.isArray(raw.career?.left) ? raw.career!.left : d.career.left,
    years: Array.isArray(raw.career?.years)
      ? raw.career!.years
      : d.career.years,
    right: Array.isArray(raw.career?.right)
      ? raw.career!.right
      : d.career.right,
  }
  const contact = {
    ...d.contact,
    ...(raw.contact || {}),
    socials: Array.isArray(raw.contact?.socials)
      ? raw.contact!.socials
      : d.contact.socials,
  }
  const footer = { ...d.footer, ...(raw.footer || {}) }

  return {
    meta: {
      title: str(metaRaw.title, d.meta.title),
      description: str(metaRaw.description, d.meta.description),
    },
    visibility: {
      showLanding: bool(visibilityRaw.showLanding, true),
      showAbout: bool(visibilityRaw.showAbout, true),
      showEdge: bool(visibilityRaw.showEdge, true),
      showCareer: bool(visibilityRaw.showCareer, true),
      showGallery: bool(visibilityRaw.showGallery, true),
      showContact: bool(visibilityRaw.showContact, true),
      showFooter: bool(visibilityRaw.showFooter, true),
      showCharacter: bool(visibilityRaw.showCharacter, true),
      showNav: bool(visibilityRaw.showNav, true),
    },
    nav: {
      brand: str(navRaw.brand, d.nav.brand),
      about: str(navRaw.about, d.nav.about),
      edge: str(navRaw.edge, d.nav.edge),
      career: str(navRaw.career, d.nav.career),
      gallery: str(navRaw.gallery, d.nav.gallery),
      contact: str(navRaw.contact, d.nav.contact),
    },
    lock: {
      kicker: str(lockRaw.kicker, d.lock.kicker),
      title: str(lockRaw.title, d.lock.title),
      copy: str(lockRaw.copy, d.lock.copy),
      placeholder: str(lockRaw.placeholder, d.lock.placeholder),
      hint: str(lockRaw.hint, d.lock.hint),
      unlockLabel: str(lockRaw.unlockLabel, d.lock.unlockLabel),
    },
    landing,
    about,
    edge,
    career,
    gallery: {
      heading: str(galleryRaw.heading, d.gallery.heading),
      headingAccent: str(galleryRaw.headingAccent, d.gallery.headingAccent),
      subheading: str(galleryRaw.subheading, d.gallery.subheading),
      toolsLabel: str(galleryRaw.toolsLabel, d.gallery.toolsLabel),
      viewAllLabel: str(galleryRaw.viewAllLabel, d.gallery.viewAllLabel),
      indexEyebrow: str(galleryRaw.indexEyebrow, d.gallery.indexEyebrow),
      indexLede: str(galleryRaw.indexLede, d.gallery.indexLede),
      backToDesk: str(galleryRaw.backToDesk, d.gallery.backToDesk),
      backToFolders: str(galleryRaw.backToFolders, d.gallery.backToFolders),
      emptyFolder: str(galleryRaw.emptyFolder, d.gallery.emptyFolder),
      categories,
    },
    contact,
    footer,
  }
}

export async function readContent(): Promise<SiteContent> {
  const raw = await fs.readFile(DATA_PATH, 'utf8')
  return normalizeContent(JSON.parse(raw) as Partial<SiteContent>)
}

export async function writeContent(content: SiteContent): Promise<void> {
  const normalized = normalizeContent(content)
  await fs.mkdir(path.dirname(DATA_PATH), { recursive: true })
  await fs.writeFile(
    DATA_PATH,
    JSON.stringify(normalized, null, 2) + '\n',
    'utf8',
  )
}
