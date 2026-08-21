import type { Metadata } from 'next'
import { Bricolage_Grotesque, IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google'
import './globals.css'
import 'lenis/dist/lenis.css'
import { readContent } from '@/lib/content'

const display = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-display',
})

const body = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  variable: '--font-body',
})

const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
})

export async function generateMetadata(): Promise<Metadata> {
  try {
    const content = await readContent()
    return {
      title: content.meta.title,
      description: content.meta.description,
    }
  } catch {
    return {
      title: 'Saroj Khanal — Trader',
      description:
        'Anonymous trader and business student. Markets, discipline, and quiet conviction.',
    }
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable} ${mono.variable}`}>
        {children}
      </body>
    </html>
  )
}
