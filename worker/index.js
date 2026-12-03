import {handleMcp} from './mcp.js';
import * as blogList from '../functions/api/blog-list.js';
import * as blogPost from '../functions/api/blog-post.js';
import * as passport from '../functions/api/passport.js';
import * as visitData from '../functions/api/visit-data.js';
import * as notionCover from '../functions/api/notion-cover.js';
import * as notionImage from '../functions/api/notion-image.js';
const routes = {'/api/notion-cover': notionCover, '/api/notion-image': notionImage, '/api/blog-list': blogList, '/api/blog-post': blogPost, '/api/passport': passport, '/api/visit-data': visitData};
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/mcp') return handleMcp(request);
    const route = routes[url.pathname];
    if (route) {
      const handler = route.onRequest || route['onRequest' + request.method[0] + request.method.slice(1).toLowerCase()];
      if (!handler) return new Response('Method not allowed', {status:405});
      if (request.method !== 'OPTIONS' && !env.NOTION_TOKEN) return Response.json({error:'Notion integration is not configured'}, {status:503});
      return handler({request, env, waitUntil: ctx.waitUntil.bind(ctx)});
    }
    if (url.pathname.startsWith('/api/')) return new Response('Not found', {status:404});
    const response = await env.ASSETS.fetch(request);
    if (response.status === 404 && request.headers.get('accept')?.includes('text/html')) {
      // Cloudflare redirects /index.html to /, which would discard the original SPA route.
      return env.ASSETS.fetch(new Request(new URL('/', request.url), request));
    }
    return response;
  }
};
