/**
 * Shadow-λ OS · Cloudflare Pages Functions catch-all for /ws/*
 */

import {
  handleCloudflareWebSocketUpgrade,
  type CloudflareEdgeEnv,
} from '../../src/core/cloudflareEdgeRuntime';

interface PagesFunctionContext {
  request: Request;
  env: CloudflareEdgeEnv;
}

export async function onRequest(context: PagesFunctionContext): Promise<Response> {
  return handleCloudflareWebSocketUpgrade(context.request, {
    ...context.env,
    CF_PAGES: '1',
  });
}
