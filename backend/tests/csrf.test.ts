import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { Request, Response, NextFunction } from 'express';
import { csrfProtection } from '../src/middleware/csrfMiddleware';

describe('CSRF Protection Middleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  const run = () =>
    csrfProtection(mockReq as Request, mockRes as Response, mockNext);

  beforeEach(() => {
    process.env.FRONTEND_URL = 'https://example.com';
    mockReq = { method: 'POST', headers: {} };
    mockRes = {
      status: jest.fn().mockReturnThis() as unknown as Response['status'],
      json: jest.fn().mockReturnThis() as unknown as Response['json'],
    };
    mockNext = jest.fn() as unknown as NextFunction;
  });

  it.each(['GET', 'HEAD', 'OPTIONS'])('allows %s requests', (method) => {
    mockReq.method = method;
    run();
    expect(mockNext).toHaveBeenCalled();
    expect(mockRes.status).not.toHaveBeenCalled();
  });

  it('allows requests from the frontend origin', () => {
    mockReq.headers!.origin = 'https://example.com';
    run();
    expect(mockNext).toHaveBeenCalled();
    expect(mockRes.status).not.toHaveBeenCalled();
  });

  it('rejects another origin without the custom header', () => {
    mockReq.headers!.origin = 'https://evil.com';
    run();
    expect(mockNext).not.toHaveBeenCalled();
    expect(mockRes.status).toHaveBeenCalledWith(403);
    expect(mockRes.json).toHaveBeenCalledWith({
      message: 'CSRF protection: custom header required for state-changing requests',
    });
  });

  it('rejects an invalid custom header value', () => {
    mockReq.headers!.origin = 'https://evil.com';
    mockReq.headers!['x-requested-with'] = 'InvalidValue';
    run();
    expect(mockNext).not.toHaveBeenCalled();
    expect(mockRes.status).toHaveBeenCalledWith(403);
    expect(mockRes.json).toHaveBeenCalledWith({
      message: 'CSRF protection: invalid custom header value',
    });
  });

  it('allows a valid custom header', () => {
    mockReq.headers!.origin = 'https://evil.com';
    mockReq.headers!['x-requested-with'] = 'XMLHttpRequest';
    run();
    expect(mockNext).toHaveBeenCalled();
    expect(mockRes.status).not.toHaveBeenCalled();
  });
});
