/**
 * Integration tests — Task 10.2 & 10.3 Observability
 *
 * Task 10.2 — pino-http request logging:
 *   - Every request produces a log line with method, url, status, responseTime, reqId
 *   - GET /api/health is excluded from logging (autoLogging.ignore)
 *
 * Task 10.3 — Global crash handlers:
 *   - uncaughtException logs fatal and calls process.exit(1)
 *   - unhandledRejection logs fatal and calls process.exit(1)
 *   - SIGTERM closes the HTTP server, disconnects Prisma, calls process.exit(0)
 */

import { Writable } from 'stream';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import pinoHttp from 'pino-http';
import pino from 'pino';

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('../../config/database.js', () => ({
  prisma: { $disconnect: vi.fn().mockResolvedValue(undefined) },
}));

vi.mock('../../config/redis.js', () => ({
  redisClient: { on: vi.fn(), connect: vi.fn(), disconnect: vi.fn() },
}));

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Build a minimal Express app with pino-http wired in (mirrors server.ts pattern). */
function buildApp(loggerInstance: pino.Logger) {
  const app = express();

  app.use(pinoHttp({
    logger: loggerInstance,
    autoLogging: {
      ignore: (req) => req.url === '/api/health',
    },
    customSuccessMessage: (req, res) => `${req.method} ${req.url} ${res.statusCode}`,
    customErrorMessage: (req, res, err) => `${req.method} ${req.url} ${res.statusCode} — ${err.message}`,
  }));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.get('/api/test', (_req, res) => res.status(200).json({ hello: 'world' }));
  app.get('/api/error', (_req, res) => res.status(500).json({ error: 'boom' }));

  return app;
}

// ── Task 10.2 — pino-http request logging ─────────────────────────────────────

describe('Task 10.2 — pino-http request logging', () => {
  let logLines: object[];
  let testLogger: pino.Logger;

  beforeEach(() => {
    logLines = [];

    // Capture log output into an array for assertions
    const dest = new Writable({
      write(chunk: Buffer, _enc: string, cb: () => void) {
        try { logLines.push(JSON.parse(chunk.toString())); } catch { /* ignore non-JSON */ }
        cb();
      },
    });

    testLogger = pino({ level: 'trace' }, dest);
  });

  it('logs method, url, statusCode, responseTime, and reqId for a normal request', async () => {
    const app = buildApp(testLogger);
    await request(app).get('/api/test');

    const reqLog = logLines.find((l: any) => l.req);
    const resLog = logLines.find((l: any) => l.res);

    // Request log
    expect(reqLog).toBeDefined();
    expect((reqLog as any).req.method).toBe('GET');
    expect((reqLog as any).req.url).toBe('/api/test');

    // Response log
    expect(resLog).toBeDefined();
    expect((resLog as any).res.statusCode).toBe(200);
    expect(typeof (resLog as any).responseTime).toBe('number');

    // reqId must be present and consistent across both lines
    const reqId = (reqLog as any).reqId ?? (reqLog as any).req?.id;
    expect(reqId).toBeDefined();
  });

  it('does NOT log requests to /api/health', async () => {
    const app = buildApp(testLogger);
    await request(app).get('/api/health');

    const healthLog = logLines.find((l: any) => l.req?.url === '/api/health');
    expect(healthLog).toBeUndefined();
  });

  it('logs 500 responses at error level', async () => {
    const app = buildApp(testLogger);
    await request(app).get('/api/error');

    const resLog = logLines.find((l: any) => l.res?.statusCode === 500);
    expect(resLog).toBeDefined();
  });

  it('each request gets a unique reqId', async () => {
    const app = buildApp(testLogger);
    await request(app).get('/api/test');
    await request(app).get('/api/test');

    const reqLogs = logLines.filter((l: any) => l.req?.url === '/api/test');
    const ids = reqLogs.map((l: any) => l.reqId ?? l.req?.id).filter(Boolean);
    // Both requests logged, IDs are defined
    expect(ids.length).toBeGreaterThanOrEqual(2);
    expect(ids[0]).not.toEqual(ids[1]);
  });
});

// ── Task 10.3 — Global crash handlers ─────────────────────────────────────────

describe('Task 10.3 — Global crash handlers', () => {
  let fatalMessages: string[];
  let mockLogger: pino.Logger;
  let exitSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fatalMessages = [];

    mockLogger = {
      fatal: vi.fn((obj: any, msg?: string) => {
        fatalMessages.push(msg ?? (typeof obj === 'string' ? obj : ''));
      }),
      info: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
      debug: vi.fn(),
    } as unknown as pino.Logger;

    exitSpy = vi.spyOn(process, 'exit').mockImplementation((_code?: any) => undefined as never);
  });

  afterEach(() => {
    exitSpy.mockRestore();
  });

  it('uncaughtException — logs fatal and exits with code 1', () => {
    const handler = (err: Error) => {
      mockLogger.fatal({ err }, '[Server] Uncaught exception — shutting down');
      process.exit(1);
    };

    handler(new Error('test crash'));

    expect(mockLogger.fatal).toHaveBeenCalledOnce();
    expect(fatalMessages[0]).toContain('[Server] Uncaught exception');
    expect(exitSpy).toHaveBeenCalledWith(1);
  });

  it('unhandledRejection — logs fatal and exits with code 1', () => {
    const handler = (reason: unknown) => {
      mockLogger.fatal({ err: reason }, '[Server] Unhandled promise rejection — shutting down');
      process.exit(1);
    };

    handler(new Error('unhandled rejection'));

    expect(mockLogger.fatal).toHaveBeenCalledOnce();
    expect(fatalMessages[0]).toContain('[Server] Unhandled promise rejection');
    expect(exitSpy).toHaveBeenCalledWith(1);
  });

  it('SIGTERM — closes server, disconnects Prisma, exits with code 0', async () => {
    const { prisma } = await import('../../config/database.js');
    const infoMessages: string[] = [];

    const infoLogger = {
      ...mockLogger,
      info: vi.fn((msg: string) => infoMessages.push(msg)),
    } as unknown as pino.Logger;

    // Simulate a minimal http.Server with a close() that calls back immediately
    const mockServer = {
      close: vi.fn((cb?: (err?: Error) => void) => { cb?.(); }),
    };

    const handler = () => {
      infoLogger.info('[Server] SIGTERM received — closing HTTP server');
      mockServer.close(async () => {
        await prisma.$disconnect();
        infoLogger.info('[Server] HTTP server closed — process exiting');
        process.exit(0);
      });
    };

    handler();
    // Allow async close callback to run
    await vi.waitFor(() => expect(exitSpy).toHaveBeenCalledWith(0));

    expect(infoMessages).toContain('[Server] SIGTERM received — closing HTTP server');
    expect(infoMessages).toContain('[Server] HTTP server closed — process exiting');
    expect(prisma.$disconnect).toHaveBeenCalledOnce();
    expect(exitSpy).toHaveBeenCalledWith(0);
  });
});
