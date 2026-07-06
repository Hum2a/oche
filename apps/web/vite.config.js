import path from 'node:path';
import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
function apiOrigin() {
    const base = process.env.VITE_API_BASE ?? 'http://localhost:8787';
    try {
        return new URL(base).origin;
    }
    catch {
        return 'http://localhost:8787';
    }
}
/** Workbox generateSW must receive a serializable RegExp — not a closure calling apiOrigin(). */
function sessionsApiUrlPattern(origin) {
    const escaped = origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`^${escaped}/sessions(?:/|\\?|$)`);
}
const API_ORIGIN = apiOrigin();
const SESSIONS_API_URL_PATTERN = sessionsApiUrlPattern(API_ORIGIN);
function injectPreconnect() {
    return {
        name: 'oche-inject-preconnect',
        transformIndexHtml(html) {
            const base = process.env.VITE_API_BASE ?? 'http://localhost:8787';
            const appOrigin = process.env.VITE_APP_ORIGIN;
            const tags = ['<link rel="preconnect" href="https://ui-avatars.com" crossorigin />'];
            let iconImage = '/icon-512.png';
            try {
                tags.unshift(`<link rel="preconnect" href="${new URL(base).origin}" crossorigin />`);
            }
            catch {
                /* ignore invalid VITE_API_BASE during dev */
            }
            if (appOrigin) {
                try {
                    const origin = new URL('/', appOrigin).href.replace(/\/$/, '');
                    iconImage = `${origin}/icon-512.png`;
                    tags.unshift(`<link rel="canonical" href="${origin}/" />`);
                    tags.push(`<meta property="og:url" content="${origin}/" />`);
                }
                catch {
                    /* ignore invalid VITE_APP_ORIGIN */
                }
            }
            tags.push(`<meta property="og:image" content="${iconImage}" />`);
            tags.push(`<meta name="twitter:image" content="${iconImage}" />`);
            return html.replace('</head>', `    ${tags.join('\n    ')}\n  </head>`);
        },
    };
}
export default defineConfig({
    envDir: path.resolve(__dirname, '../..'),
    define: {
        __APP_VERSION__: JSON.stringify(JSON.parse(readFileSync(path.resolve(__dirname, 'package.json'), 'utf8')).version),
    },
    plugins: [
        react(),
        tailwindcss(),
        injectPreconnect(),
        VitePWA({
            registerType: 'autoUpdate',
            includeAssets: [
                'favicon.ico',
                'favicon-32.png',
                'icon.svg',
                'icon-maskable.svg',
                'apple-touch-icon.png',
                'icon-192.png',
                'icon-512.png',
                'openapi.json',
            ],
            manifest: {
                name: 'Oche - Game Session Dashboard',
                short_name: 'Oche',
                description: 'Venue scoreboard for 501-style sessions',
                theme_color: '#0e1116',
                background_color: '#0e1116',
                display: 'standalone',
                start_url: '/',
                icons: [
                    { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
                    { src: '/icon-maskable.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
                    { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
                    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
                    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
                ],
            },
            workbox: {
                globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
                navigateFallback: '/index.html',
                navigateFallbackDenylist: [/^\/docs\//, /^\/assets\//, /^\/sw\.js$/, /^\/registerSW\.js$/],
                runtimeCaching: [
                    {
                        urlPattern: SESSIONS_API_URL_PATTERN,
                        handler: 'NetworkFirst',
                        options: {
                            cacheName: 'oche-api-read',
                            networkTimeoutSeconds: 5,
                            expiration: { maxEntries: 48, maxAgeSeconds: 86_400 },
                            cacheableResponse: { statuses: [0, 200] },
                        },
                    },
                ],
            },
        }),
    ],
    resolve: { alias: { '@': path.resolve(__dirname, './src') } },
    build: { target: 'es2022', sourcemap: true },
});
