import posthog from "posthog-js";

/** PostHog is set up once here. Both pages import this module, so it runs once per page load. */
const token = import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = import.meta.env.VITE_PUBLIC_POSTHOG_HOST;

let configured = false;

function missing(name: string) {
  const message = `${name} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${name} is configured`;
  // A missing key must never break the site: loud while developing, silent in production.
  if (import.meta.env.DEV) console.error(new Error(message));
}

if (!token) missing("VITE_PUBLIC_POSTHOG_PROJECT_TOKEN");
else if (!host) missing("VITE_PUBLIC_POSTHOG_HOST");
else {
  posthog.init(token, {
    api_host: host,
    defaults: "2026-08-30",
    // Uncaught errors and unhandled promise rejections (window.onerror / onunhandledrejection) become $exception events.
    capture_exceptions: true,
    // Service identity for PostHog Logs. Only lines sent through `siteLog` below are exported; console capture stays off.
    logs: {
      serviceName: "project-breach-website",
      environment: import.meta.env.MODE,
    },
  });
  configured = true;
}

/** Dedicated logger for PostHog Logs. Sends structured records only when PostHog is configured, and never throws. */
export const siteLog = {
  info(message: string, attributes?: Record<string, string | number | boolean>) {
    if (configured) {
      try {
        posthog.logger.info(message, attributes);
      } catch {
        // Logging must never break the site.
      }
    }
  },
};

// Emitted once per page load, so a fresh visit is enough to find the service in PostHog Logs.
siteLog.info("site page loaded", { page: window.location.pathname });

export { posthog };
