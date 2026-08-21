import AuthGate from '@/components/AuthGate'
import GalleryIndex from '@/components/gallery/GalleryIndex'

export default function GalleryPage() {
  return (
    <AuthGate>
      <GalleryIndex />
    </AuthGate>
  )
}
