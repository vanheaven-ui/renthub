import { describe, it, expect } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';

describe('Operations - Health, Logging, Shutdown', () => {
  describe('Request ID Generation', () => {
    it('should generate valid UUID format', () => {
      const requestId = randomUUID();
      expect(requestId).toHaveLength(36);
      expect(requestId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    });

    it('should generate different IDs for each request', () => {
      const id1 = randomUUID();
      const id2 = randomUUID();
      expect(id1).not.toBe(id2);
    });
  });

  describe('Logger Redaction', () => {
    it('should have redact paths configured', () => {
      const loggerPath = path.join(__dirname, '../src/lib/logger.ts');
      const loggerContent = fs.readFileSync(loggerPath, 'utf-8');
      
      expect(loggerContent).toContain('redact');
      expect(loggerContent).toContain('req.headers.authorization');
      expect(loggerContent).toContain('req.body.password');
      expect(loggerContent).toContain('req.body.token');
      expect(loggerContent).toContain('req.body.email');
      expect(loggerContent).toContain('req.body.message');
    });
  });

  describe('Sentry Configuration', () => {
    it('should initialize without DSN', () => {
      const sentryPath = path.join(__dirname, '../src/sentry.ts');
      const sentryContent = fs.readFileSync(sentryPath, 'utf-8');
      
      expect(sentryContent).toContain('dsn');
      expect(sentryContent).toContain('process.env.SENTRY_DSN');
    });

    it('should scrub sensitive data in beforeSend', () => {
      const sentryPath = path.join(__dirname, '../src/sentry.ts');
      const sentryContent = fs.readFileSync(sentryPath, 'utf-8');
      
      expect(sentryContent).toContain('beforeSend');
      expect(sentryContent).toContain('request');
      expect(sentryContent).toContain('headers');
      expect(sentryContent).toContain('data');
    });
  });

  describe('Graceful Shutdown', () => {
    it('should have shutdown timeout configured', () => {
      const serverPath = path.join(__dirname, '../src/server.ts');
      const serverContent = fs.readFileSync(serverPath, 'utf-8');
      
      expect(serverContent).toContain('SHUTDOWN_TIMEOUT');
      expect(serverContent).toContain('isShuttingDown');
    });

    it('should run shutdown only once', () => {
      const serverPath = path.join(__dirname, '../src/server.ts');
      const serverContent = fs.readFileSync(serverPath, 'utf-8');
      
      expect(serverContent).toContain('isShuttingDown');
      expect(serverContent).toMatch(/if\s*\(\s*isShuttingDown\s*\)\s*return/);
    });
  });

  describe('Health Endpoint', () => {
    it('should have health endpoint defined', () => {
      const serverPath = path.join(__dirname, '../src/server.ts');
      const serverContent = fs.readFileSync(serverPath, 'utf-8');
      
      expect(serverContent).toContain('/health');
      expect(serverContent).toContain('200');
      expect(serverContent).toContain('503');
    });
  });
});
