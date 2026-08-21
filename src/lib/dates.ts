export function formatUploadDate(iso?: string) {
  if (!iso) return 'Unknown date'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Unknown date'
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function sortImagesByDate<T extends { uploadedAt?: string }>(images: T[]) {
  return [...images].sort((a, b) => {
    const ta = a.uploadedAt ? Date.parse(a.uploadedAt) : 0
    const tb = b.uploadedAt ? Date.parse(b.uploadedAt) : 0
    return tb - ta
  })
}
