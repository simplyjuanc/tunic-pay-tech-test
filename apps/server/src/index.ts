import { serve } from '@hono/node-server'
import { OpenAPIHono } from '@hono/zod-openapi'
import { cors } from 'hono/cors'
import { logger as honoLogger } from 'hono/logger'
import { notFound, onError } from 'stoker/middlewares'
import { defaultHook } from 'stoker/openapi'
import { healthRouter } from './router/health.js'
import { searchRouter } from './router/search.js'
import { assessRouter } from './router/assess.js'
import { logger } from './utils/logger.js'

const app = new OpenAPIHono({defaultHook})




app.use(honoLogger())
app.notFound(notFound)
app.onError(onError)

// Very permissive CORS policy - use only in localhost
app.use(
  "/*",
  cors({
    origin: "*",
    allowMethods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    exposeHeaders: ["Content-Length"],
    credentials: true,
  }),
);

app.route("/api/health", healthRouter);
app.route("/api/v1/search", searchRouter);
app.route("/api/v1/assess", assessRouter);


serve({
  fetch: app.fetch,
  port: 3000
}, (info) => {
  logger.info("server started", { port: info.port })
})
