/** Privacy-preserving analytics - only loads when env is set (no PII). */
export function initAnalytics(): void {
  const plausibleDomain = import.meta.env.VITE_PLAUSIBLE_DOMAIN;
  if (plausibleDomain) {
    const script = document.createElement('script');
    script.defer = true;
    script.dataset.domain = plausibleDomain;
    script.src = 'https://plausible.io/js/script.js';
    document.head.appendChild(script);
    return;
  }

  const cfToken = import.meta.env.VITE_CF_WEB_ANALYTICS_TOKEN;
  if (cfToken) {
    const script = document.createElement('script');
    script.defer = true;
    script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    script.dataset.cfBeacon = JSON.stringify({ token: cfToken });
    document.head.appendChild(script);
  }
}
