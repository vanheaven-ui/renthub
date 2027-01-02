import * as Sentry from "@sentry/node";

const SENTRY_DSN = process.env.SENTRY_DSN;

if (SENTRY_DSN) {
  Sentry.init({
    dsn: SENTRY_DSN,
    environment: process.env.NODE_ENV || "development",
    tracesSampleRate: 0.1, // 10% of transactions sampled for performance monitoring
    beforeSend(event, hint) {
      // Scrub sensitive data
      if (event.request) {
        if (event.request.headers) {
          delete event.request.headers.authorization;
          delete event.request.headers.cookie;
          delete event.request.headers["x-api-key"];
        }
        if (event.request.data) {
          delete event.request.data.password;
          delete event.request.data.currentPassword;
          delete event.request.data.newPassword;
          delete event.request.data.token;
          delete event.request.data.otp;
          delete event.request.data.otpCode;
          delete event.request.data.email;
          delete event.request.data.message;
          delete event.request.data.content;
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
}

export { Sentry };
