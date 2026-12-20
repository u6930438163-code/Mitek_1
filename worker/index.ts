/**
 * Shadow-λ OS · Cloudflare Workers Entry Point (Workers + Static Assets)
 *
 * Routes:
 *   - /api/*  -> Web-Standard Zero-Trust Edge API (HMAC-SHA256, Anti-Replay Nonce, KV state)
 *   - /ws/*   -> Authenticated WebSocketPair live transmission
 *   - /*      -> Static Vite SPA assets from env.ASSETS with hardened stealth headers
 */

import {
  buildEdgeSecurityHeaders,
  handleCloudflareApiRequest,
  handleCloudflareWebSocketUpgrade,
  type CloudflareEdgeEnv,
} from '../src/core/cloudflareEdgeRuntime';

export default {
  async fetch(request: Request, env: CloudflareEdgeEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      return handleCloudflareApiRequest(request, env);
    }

    if (url.pathname.startsWith('/ws/')) {
      return handleCloudflareWebSocketUpgrade(request, env);
    }

    if (env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);
      const headers = new Headers(assetRes.headers);
      const secHeaders = buildEdgeSecurityHeaders(false);
      secHeaders.forEach((value, key) => {
        if (!headers.has(key)) {
          headers.set(key, value);
        }
      });
      headers.delete('X-Powered-By');
      headers.delete('Server');
      return new Response(assetRes.body, {
        status: assetRes.status,
        statusText: assetRes.statusText,
        headers,
      });
    }

    return new Response('Shadow-λ OS Cloudflare Worker active. Run `npm run build` to bundle ./dist static assets.', {
      status: 200,
      headers: buildEdgeSecurityHeaders(false),
    });
  },
};
