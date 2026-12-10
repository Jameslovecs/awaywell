import type { Plugin } from 'vite';
import { handleApi } from './api';

export function travelApiPlugin(key: string, handler = handleApi): Plugin {
  return {
    name: 'awaywell-travel-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/travel/')) return next();
        try {
          let body = '';
          for await (const chunk of req) {
            body += String(chunk);
            if (body.length > 24000) {
              res.statusCode = 413;
              res.end(JSON.stringify({ error: 'Search request is too large.' }));
              return;
            }
          }
          const headers = new Headers();
          for (const [name, value] of Object.entries(req.headers))
            if (typeof value === 'string') headers.set(name, value);
          const request = new Request(`http://127.0.0.1:5189${req.url}`, {
            method: req.method,
            headers,
            ...(body ? { body } : {}),
          });
          const response = await handler(request, { SERPAPI_API_KEY: key });
          res.statusCode = response.status;
          response.headers.forEach((value, name) => res.setHeader(name, value));
          res.end(await response.text());
        } catch {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: 'Search could not be completed.' }));
        }
      });
    },
  };
}
