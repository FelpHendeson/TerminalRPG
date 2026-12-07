import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest { return { name: 'Terminal RPG', short_name: 'RPG', description: 'RPG web mobile-first', start_url: '/', display: 'standalone', background_color: '#101419', theme_color: '#101419', icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }] }; }
