import { Request, Response, NextFunction } from 'express';

/**
 * CSRF protection middleware using Origin header + custom header
 * Works across Vercel (HTTPS + CORS) and Render
 * Custom header: X-Requested-With
 */
export const csrfProtection = (req: Request, res: Response, next: NextFunction) => {
  // Skip for GET, HEAD, OPTIONS (safe methods)
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const origin = req.headers.origin;
  const frontendUrl = process.env.FRONTEND_URL;

  // Allow requests from the same origin
  if (origin === frontendUrl) {
    return next();
  }

  // Check for custom header for cross-origin requests
  const customHeader = req.headers['x-requested-with'];

  if (!customHeader) {
    return res.status(403).json({ 
      message: 'CSRF protection: custom header required for state-changing requests' 
    });
  }

  // Optional: Validate custom header value
  if (customHeader !== 'XMLHttpRequest') {
    return res.status(403).json({ 
      message: 'CSRF protection: invalid custom header value' 
    });
  }

  next();
};
