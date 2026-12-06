/**
 * Vercel Serverless Function entry point.
 *
 * Every request under /api/v1/* is rewritten to this single function by
 * vercel.json (Vercel Functions do not support catch-all route segments).
 * The original request URL is preserved, so the NestJS application compiled to
 * backend/dist can match its own routes under the /api/v1 global prefix.
 *
 * The root package.json is an ES module, therefore this file uses ESM syntax.
 */
import serverModule from '../backend/dist/serverless.js';

const handler = serverModule.default || serverModule.handler || serverModule;

export default handler;
