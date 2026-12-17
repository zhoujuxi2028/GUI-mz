import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { ApiError } from './api-error.js';

const MAX_BODY_BYTES = 1024 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

/** 把 `/api/users/:id` 与实际路径匹配，成功返回参数对象，失败返回 null。 */
export function matchPath(pattern, pathname) {
  const patternSegments = pattern.split('/').filter(Boolean);
  const pathSegments = pathname.split('/').filter(Boolean);
  if (patternSegments.length !== pathSegments.length) return null;
  const params = {};
  for (let i = 0; i < patternSegments.length; i += 1) {
    const seg = patternSegments[i];
    if (seg.startsWith(':')) {
      if (!pathSegments[i]) return null;
      try {
        params[seg.slice(1)] = decodeURIComponent(pathSegments[i]);
      } catch {
        throw new ApiError(400, '非法路径参数');
      }
    } else if (seg !== pathSegments[i]) {
      return null;
    }
  }
  return params;
}

function sendJson(res, status, body) {
  const text = body === undefined || body === null ? '' : JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(text),
  });
  res.end(text);
}

function readBody(req) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        rejectBody(new ApiError(413, '请求体超过 1 MiB 限制'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (raw.trim() === '') return resolveBody(undefined);
      try {
        resolveBody(JSON.parse(raw));
      } catch {
        rejectBody(new ApiError(400, '请求体不是合法 JSON'));
      }
    });
    req.on('error', rejectBody);
  });
}

function serveStatic(res, pathname, mounts) {
  const mount = [...mounts]
    .sort((a, b) => b.prefix.length - a.prefix.length)
    .find((item) => pathname.startsWith(item.prefix));
  if (!mount) throw new ApiError(404, '资源不存在');

  const rest = pathname.slice(mount.prefix.length) || 'index.html';
  const rootDir = resolve(mount.dir);
  const filePath = resolve(rootDir, rest === '' ? 'index.html' : rest);
  if (filePath !== rootDir && !filePath.startsWith(`${rootDir}${sep}`)) {
    throw new ApiError(403, '非法路径');
  }

  let target = filePath;
  try {
    if (statSync(target).isDirectory()) target = resolve(target, 'index.html');
  } catch {
    throw new ApiError(404, '资源不存在');
  }

  let content;
  try {
    content = readFileSync(target);
  } catch {
    throw new ApiError(404, '资源不存在');
  }

  res.writeHead(200, {
    'content-type': MIME[extname(target)] ?? 'application/octet-stream',
    'content-length': content.length,
  });
  res.end(content);
}

/**
 * 创建 HTTP 服务。
 * - routes: [{ method, path, handler }]，handler 收到 { params, query, body, headers }
 * - staticMounts: [{ prefix, dir }]，按前缀最长优先匹配
 */
export function createHttpServer({ routes = [], staticMounts = [], logger = console }) {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      const pathname = url.pathname;

      if (pathname === '/api' || pathname.startsWith('/api/')) {
        let pathMatched = false;
        for (const route of routes) {
          const params = matchPath(route.path, pathname);
          if (!params) continue;
          pathMatched = true;
          if (route.method !== req.method) continue;
          const body = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)
            ? await readBody(req)
            : undefined;
          const result = await route.handler({
            params,
            query: Object.fromEntries(url.searchParams.entries()),
            body,
            headers: req.headers,
          });
          sendJson(res, result?.status ?? 200, result?.body ?? null);
          return;
        }
        throw new ApiError(pathMatched ? 405 : 404, pathMatched ? '方法不允许' : '接口不存在');
      }

      if (req.method !== 'GET' && req.method !== 'HEAD') throw new ApiError(405, '方法不允许');
      serveStatic(res, pathname, staticMounts);
    } catch (error) {
      if (error instanceof ApiError) {
        sendJson(res, error.status, {
          message: error.message,
          ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
        });
        return;
      }
      logger.error?.(error);
      sendJson(res, 500, { message: '服务器内部错误' });
    }
  });
}
