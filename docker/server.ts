import { Hono } from 'hono';
import { cors } from 'hono/cors';

const app = new Hono();

app.use('*', cors());

app.get('/health', (c) => {
  return c.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/version', (c) => {
  const tool = c.req.query('tool') || 'bun';
  return c.json({ version: '1.0.0', tool });
});

app.post('/session', async (c) => {
  const body = await c.req.json();
  const { prompt, files, readOnlyContext, model, systemPrompt } = body;

  console.log(`[Session] Creating session with model: ${model}`);
  console.log(`[Session] Prompt: ${prompt.substring(0, 100)}...`);

  return c.json({
    status: 'success',
    result: {
      patch: '',
      summary: 'Session completed',
      transcript: '',
    },
  });
});

const port = parseInt(process.env.PORT || '3000', 10);

console.log(`[Worker] Starting server on port ${port}`);

export default {
  port,
  fetch: app.fetch,
};
