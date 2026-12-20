export interface Env {
  ASSETS?: { fetch: (req: Request) => Promise<Response> };
  GITHUB_OWNER?: string;
  GITHUB_REPO?: string;
  GITHUB_BRANCH?: string;
  MITEK_API_TOKEN?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/health') {
      return Response.json({
        ok: true,
        runtime: 'cloudflare-workers',
        system: 'Mitek_1 Linux SI',
        version: '3.0.0',
      });
    }
    if (url.pathname === '/api/status') {
      return Response.json({
        ok: true,
        repo: `${env.GITHUB_OWNER || 'u6930438163-code'}/${env.GITHUB_REPO || 'Mitek_1'}`,
        branch: env.GITHUB_BRANCH || 'main',
        tokenConfigured: Boolean(env.MITEK_API_TOKEN?.trim()),
      });
    }
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('Mitek_1 Linux SI Worker', { status: 200 });
  },
};
