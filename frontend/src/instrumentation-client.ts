import * as Sentry from "@sentry/nextjs";

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn: SENTRY_DSN,
  environment: process.env.NODE_ENV || "development",
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,
  beforeSend(event) {
    // Scrub sensitive data
    if (event.request) {
      if (event.request.headers) {
        delete event.request.headers.authorization;
        delete event.request.headers.cookie;
        delete event.request.headers["x-api-key"];
      }
      if (event.request.data) {
        const data = event.request.data as Record<string, unknown>;
        delete data.password;
        delete data.currentPassword;
        delete data.newPassword;
        delete data.token;
        delete data.otp;
        delete data.otpCode;
        delete data.email;
        delete data.message;
        delete data.content;
      }
    }
    // Scrub user data
    if (event.user) {
      delete event.user.email;
      delete event.user.username;
    }
    return event;
  },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
