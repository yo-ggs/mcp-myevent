const { createServer } = require('node:http');
const { createMcpHandler } = require('@modelcontextprotocol/server');
const { toNodeHandler } = require('@modelcontextprotocol/node');
const { buildServer } = require('./buildServer');

// « Authorization: Bearer abc123 » → « abc123 » (undefined si le header manque)
function tokenFrom(request) {
  return request?.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || undefined;
}

// Le serveur HTTP. Séparé de server.js pour que les tests puissent le lancer sur un port libre.
function createApp() {
  // createMcpHandler appelle buildServer à CHAQUE requête HTTP, avec la requête reçue :
  // chaque appel a donc son propre serveur MCP, avec le bon token.
  const handler = createMcpHandler(({ requestInfo }) => buildServer(tokenFrom(requestInfo)));
  // toNodeHandler adapte ce handler au module http de Node
  const mcp = toNodeHandler(handler);

  return createServer((req, res) => {
    if (req.url === '/mcp' || req.url.startsWith('/mcp?')) {
      return mcp(req, res);
    }
    // Toute autre adresse : une petite page d'aide (utile aussi pour vérifier que Render répond)
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Serveur MCP MyEvent : connecter un client MCP sur /mcp');
  });
}

module.exports = { createApp };
