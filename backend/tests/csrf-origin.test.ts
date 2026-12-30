import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { csrfProtection } from '../src/middleware/csrfMiddleware';
import { Request, Response, NextFunction } from 'express';

describe('CSRF Middleware - Unknown Origin Rejection', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    process.env.CORS_ORIGINS = 'https://example.com,https://app.example.com';
    process.env.FRONTEND_URL = 'https://example.com';
    mockReq = {
      method: 'POST',
      headers: {},
    };
    mockRes = {
      status: jest.fn().mockReturnThis() as unknown as Response['status'],
      json: jest.fn().mockReturnThis() as unknown as Response['json'],
    };
    mockNext = jest.fn() as unknown as NextFunction;
  });

  it('rejects POST from unknown origin', () => {
    mockReq.headers!.origin = 'https://evil.com';
    csrfProtection(mockReq as Request, mockRes as Response, mockNext);
    expect(mockRes.status).toHaveBeenCalledWith(403);
    expect(mockRes.json).toHaveBeenCalledWith({
      message: 'CSRF protection: origin not allowed',
    });
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('allows POST from allowed origin without custom header', () => {
    mockReq.headers!.origin = 'https://example.com';
    csrfProtection(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalled();
    expect(mockRes.status).not.toHaveBeenCalled();
  });

  it('allows POST from allowed origin in CORS_ORIGINS', () => {
    mockReq.headers!.origin = 'https://app.example.com';
    csrfProtection(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalled();
    expect(mockRes.status).not.toHaveBeenCalled();
  });

  it('allows GET from unknown origin (safe method)', () => {
    mockReq.method = 'GET';
    mockReq.headers!.origin = 'https://evil.com';
    csrfProtection(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalled();
  });

  it('falls back to FRONTEND_URL when CORS_ORIGINS not set', () => {
    delete process.env.CORS_ORIGINS;
    mockReq.headers!.origin = 'https://example.com';
    csrfProtection(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalled();
  });
});
