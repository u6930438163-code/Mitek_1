import app from './index.ts';

export default {
  fetch(request, env, ctx) {
    return app.fetch(request, env, ctx);
  },
};
