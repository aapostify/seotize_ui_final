// Cloudflare Pages runs this for /blogs and everything below it, and deploys it with the site.
// The code lives in workers/blog-worker.js; context.env.ASSETS serves the static files.
import blog from '../../workers/blog-worker.js';

export const onRequest = context => blog.fetch(context.request, context.env);
