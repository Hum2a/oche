/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE?: string;
  readonly VITE_APP_ORIGIN?: string;
  /** Plausible domain - analytics load only when set (e.g. oche.example.com). */
  readonly VITE_PLAUSIBLE_DOMAIN?: string;
  /** Cloudflare Web Analytics token - optional alternative to Plausible. */
  readonly VITE_CF_WEB_ANALYTICS_TOKEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** Injected at build time from apps/web/package.json (see vite.config.ts). */
declare const __APP_VERSION__: string;
