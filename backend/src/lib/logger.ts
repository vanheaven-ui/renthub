import pino from "pino";

// Redact sensitive data from logs
const redactPaths = [
  "req.headers.authorization",
  "req.headers.cookie",
  "req.headers['x-api-key']",
  "req.body.password",
  "req.body.currentPassword",
  "req.body.newPassword",
  "req.body.token",
  "req.body.otp",
  "req.body.otpCode",
  "req.body.email",
  "req.body.message",
  "req.body.content",
  "req.query.token",
  "res.headers['set-cookie']",
];

export const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  redact: redactPaths,
  serializers: {
    err: pino.stdSerializers.err,
    req: pino.stdSerializers.req,
    res: pino.stdSerializers.res,
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});
