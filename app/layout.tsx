import type { Metadata, Viewport } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Terminal RPG — Sua lenda começa aqui', description: 'Entre no reino, crie sua conta e comece uma nova jornada.' };
export const viewport: Viewport = { themeColor: '#101419' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="pt-BR"><body>{children}</body></html>; }
