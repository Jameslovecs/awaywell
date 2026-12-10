import { handleApi, type Env } from './api';
import assets from 'virtual:awaywell-assets';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return handleApi(request, env);
    if (!['GET', 'HEAD'].includes(request.method))
      return new Response('Method not allowed', { status: 405 });
    let path: string;
    try {
      path = decodeURIComponent(url.pathname);
    } catch {
      return new Response('Invalid path', { status: 400 });
    }
    if (path === '/') path = '/index.html';
    const asset = assets[path];
    if (!asset) return new Response('Not found', { status: 404 });
    const headers: Record<string, string> = {
      'Content-Type': asset.type,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cache-Control':
        path === '/index.html' || path === '/sw.js'
          ? 'no-cache, no-store, must-revalidate'
          : path.startsWith('/assets/')
            ? 'public, max-age=31536000, immutable'
            : 'public, max-age=3600',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Content-Security-Policy':
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://*.googleusercontent.com https://*.gstatic.com; connect-src 'self' https://geocoding-api.open-meteo.com https://api.open-meteo.com https://api.frankfurter.dev; font-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com; form-action 'self'",
    };
    if (path === '/sw.js') headers['Service-Worker-Allowed'] = '/';
    if (request.method === 'HEAD') return new Response(null, { headers });
    const binary = atob(asset.data),
      bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Response(bytes, { headers });
  },
};
