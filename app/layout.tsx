import type { Metadata, Viewport } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Terminal RPG', description: 'Fundação do RPG web mobile-first' };
export const viewport: Viewport = { themeColor: '#101419' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="pt-BR"><body>{children}</body></html>; }
