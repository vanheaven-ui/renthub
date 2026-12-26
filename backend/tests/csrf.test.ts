import { describe, it, expect, beforeEach } from '@jest/globals';
import { csrfProtection } from '../src/middleware/csrfMiddleware';
import { Request, Response, NextFunction } from 'express';

describe('CSRF Protection Middleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: any;

  beforeEach(() => {
    mockReq = {
      method: 'POST',
      headers: {},
    };
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    mockNext = jest.fn();
  });

  it('allows GET requests without CSRF protection', () => {
    mockReq.method = 'GET';
    csrfProtection(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalled();
    expect(mockRes.status).not.toHaveBeenCalled();
  });

  it('allows HEAD requests without CSRF protection', () => {
    mockReq.method = 'HEAD';
    csrfProtection(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalled();
    expect(mockRes.status).not.toHaveBeenCalled();
  });

  it('allows OPTIONS requests without CSRF protection', () => {
    mockReq.method = 'OPTIONS';
    csrfProtection(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalled();
    expect(mockRes.status).not.toHaveBeenCalled();
  });

  it('allows requests from the same origin', () => {
    process.env.FRONTEND_URL = 'https://example.com';
    if (mockReq.headers) {
      mockReq.headers.origin = 'https://example.com';
    }
    csrfProtection(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalled();
    expect(mockRes.status).not.toHaveBeenCalled();
  });

  it('rejects requests without custom header for state-changing methods', () => {
    mockReq.method = 'POST';
    if (mockReq.headers) {
      mockReq.headers.origin = 'https://evil.com';
    }
    csrfProtection(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).not.toHaveBeenCalled();
    expect(mockRes.status).toHaveBeenCalledWith(403);
    expect(mockRes.json).toHaveBeenCalledWith({
      message: 'CSRF protection: custom header required for state-changing requests',
    });
  });

  it('rejects requests with invalid custom header value', () => {
    mockReq.method = 'POST';
    if (mockReq.headers) {
      mockReq.headers.origin = 'https://evil.com';
      mockReq.headers['x-requested-with'] = 'InvalidValue';
    }
    csrfProtection(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).not.toHaveBeenCalled();
    expect(mockRes.status).toHaveBeenCalledWith(403);
    expect(mockRes.json).toHaveBeenCalledWith({
      message: 'CSRF protection: invalid custom header value',
    });
  });

  it('allows requests with valid custom header', () => {
    mockReq.method = 'POST';
    if (mockReq.headers) {
      mockReq.headers.origin = 'https://evil.com';
      mockReq.headers['x-requested-with'] = 'XMLHttpRequest';
    }
    csrfProtection(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalled();
    expect(mockRes.status).not.toHaveBeenCalled();
  });
});
