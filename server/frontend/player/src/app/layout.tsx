import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'SlotPol — Play Now',
  description: 'Premium online slot games — 353 games from top providers',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
