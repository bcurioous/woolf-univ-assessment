import { Hono } from 'hono';
import { serve } from "@hono/node-server";
import { trpcServer } from '@hono/trpc-server'
import { appRouter } from './trpcRouter';
import { cors } from 'hono/cors';

// import { User } from '@woolf/shared';

const app = new Hono();

// allow CORS from frontend
app.use(
  '/trpc/*',
  cors({
    origin: 'http://localhost:5173',  // allow Vite dev server
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    allowHeaders: ['Content-Type'],
  })
);

app.use(
  '/trpc/*',
  trpcServer({
    router: appRouter,
  })
)


app.get('/', (c) => c.json({ message: 'Hono server running!' }));

// Node.js entrypoint
serve({
  fetch: app.fetch,
  port: 3000,
}, (info) => {
  console.log(`🚀 Server running at http://localhost:${info.port}`);
});

export type AppRouter = typeof appRouter; // export for trpc-client