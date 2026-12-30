import { Request, Response, NextFunction } from 'express';

/**
 * Parse CORS_ORIGINS environment variable into an array of allowed origins
 * Falls back to FRONTEND_URL if CORS_ORIGINS is not set
 */
function getAllowedOrigins(): string[] {
  const corsOrigins = process.env.CORS_ORIGINS;
  const frontendUrl = process.env.FRONTEND_URL;
  
  if (!corsOrigins) {
    return frontendUrl ? [frontendUrl] : [];
  }
  
  return corsOrigins.split(',').map(origin => origin.trim()).filter(Boolean);
}

/**
 * Check if an origin is in the allowed list
 */
function isOriginAllowed(origin: string): boolean {
  const allowedOrigins = getAllowedOrigins();
  if (allowedOrigins.length === 0) return false;
  
  return allowedOrigins.some(allowed => {
    // Exact match
    if (allowed === origin) return true;
    return false;
  });
}

/**
 * CSRF protection middleware using Origin header + custom header
 * Works across Vercel (HTTPS + CORS) and Render
 * Custom header: X-Requested-With
 * Rejects unknown origins on state-changing requests
 */
export const csrfProtection = (req: Request, res: Response, next: NextFunction) => {
  // Skip for GET, HEAD, OPTIONS (safe methods)
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const origin = req.headers.origin;

  // Reject unknown origins on state-changing requests
  if (origin && !isOriginAllowed(origin)) {
    return res.status(403).json({ 
      message: 'CSRF protection: origin not allowed' 
    });
  }

  // Allow requests from allowed origins without custom header
  if (origin && isOriginAllowed(origin)) {
    return next();
  }

  // Check for custom header for cross-origin requests
  const customHeader = req.headers['x-requested-with'];

  if (!customHeader) {
    return res.status(403).json({ 
      message: 'CSRF protection: custom header required for state-changing requests' 
    });
  }

  // Validate custom header value
  if (customHeader !== 'XMLHttpRequest') {
    return res.status(403).json({ 
      message: 'CSRF protection: invalid custom header value' 
    });
  }

  next();
};
