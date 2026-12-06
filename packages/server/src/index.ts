import { createUmbraHexServer } from './server.js';

const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';
const server = createUmbraHexServer({ host: HOST });

server.listen(PORT, HOST).then((boundPort) => {
  const mode = server.clientDistDir
    ? `single-origin (serving client from ${server.clientDistDir})`
    : 'api-only (client dist not found)';
  console.log(`[umbra-hex/server] Listening on http://${HOST}:${boundPort} [${mode}]`);
});
