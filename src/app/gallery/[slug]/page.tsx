import AuthGate from '@/components/AuthGate'
import GalleryCategoryView from '@/components/gallery/GalleryCategoryView'

type Props = { params: Promise<{ slug: string }> }

export default async function GallerySlugPage({ params }: Props) {
  const { slug } = await params
  return (
    <AuthGate>
      <GalleryCategoryView slug={slug} />
    </AuthGate>
  )
}
