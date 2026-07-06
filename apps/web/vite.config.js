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
function injectPreconnect() {
    return {
        name: 'oche-inject-preconnect',
        transformIndexHtml(html) {
            const base = process.env.VITE_API_BASE ?? 'http://localhost:8787';
            const appOrigin = process.env.VITE_APP_ORIGIN;
            const tags = ['<link rel="preconnect" href="https://ui-avatars.com" crossorigin />'];
            try {
                tags.unshift(`<link rel="preconnect" href="${new URL(base).origin}" crossorigin />`);
            }
            catch {
                /* ignore invalid VITE_API_BASE during dev */
            }
            if (appOrigin) {
                try {
                    tags.unshift(`<link rel="canonical" href="${new URL('/', appOrigin).href}" />`);
                }
                catch {
                    /* ignore invalid VITE_APP_ORIGIN */
                }
            }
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
            includeAssets: ['icon.svg', 'openapi.json'],
            manifest: {
                name: 'Oche - Game Session Dashboard',
                short_name: 'Oche',
                description: 'Venue scoreboard for 501-style sessions',
                theme_color: '#c41e3a',
                background_color: '#1a1a1f',
                display: 'standalone',
                start_url: '/',
                icons: [
                    { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
                    { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
                ],
            },
            workbox: {
                globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
                navigateFallback: '/index.html',
                navigateFallbackDenylist: [/^\/docs\//, /^\/assets\//, /^\/sw\.js$/, /^\/registerSW\.js$/],
                runtimeCaching: [
                    {
                        urlPattern: ({ url }) => url.origin === apiOrigin() && /^\/sessions(\/|$|\?)/.test(url.pathname),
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
