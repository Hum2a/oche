import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
function injectPreconnect() {
    return {
        name: 'oche-inject-preconnect',
        transformIndexHtml(html) {
            const base = process.env.VITE_API_BASE ?? 'http://localhost:8787';
            const tags = ['<link rel="preconnect" href="https://ui-avatars.com" crossorigin />'];
            try {
                tags.unshift(`<link rel="preconnect" href="${new URL(base).origin}" crossorigin />`);
            }
            catch {
                /* ignore invalid VITE_API_BASE during dev */
            }
            return html.replace('</head>', `    ${tags.join('\n    ')}\n  </head>`);
        },
    };
}
export default defineConfig({
    envDir: path.resolve(__dirname, '../..'),
    plugins: [react(), tailwindcss(), injectPreconnect()],
    resolve: { alias: { '@': path.resolve(__dirname, './src') } },
    build: { target: 'es2022', sourcemap: true },
});
