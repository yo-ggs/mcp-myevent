const { McpServer } = require('@modelcontextprotocol/server');
const { registerSearchAddress } = require('./tools/searchAddress');
const { registerPreviewEvent } = require('./tools/previewEvent');
const { registerCreateEvent } = require('./tools/createEvent');
const { registerListMyEvents } = require('./tools/listMyEvents');
const { registerUpdateDraft } = require('./tools/updateDraft');
const { registerCreateEventPrompt } = require('./prompt');
const { registerResources } = require('./resources');

// Construit un serveur MCP pour UNE requête, qui connaît le token MyEvent de l'appelant.
// Les outils qui parlent au backend reçoivent ce token ; les autres n'en ont pas besoin.
function buildServer(token) {
  const server = new McpServer(
    { name: 'myevent', title: 'MyEvent', version: '1.0.0' },
    {
      // Envoyé à l'IA dès la connexion : le mode d'emploi du serveur en 2 phrases
      instructions:
        "Serveur de l'app MyEvent. Pour créer un événement : poser les questions une à une " +
        '(update_draft enregistre le brouillon au fur et à mesure), vérifier avec preview_event, ' +
        "puis create_event seulement après l'accord de l'utilisateur.",
    },
  );

  registerSearchAddress(server);
  registerPreviewEvent(server);
  registerCreateEvent(server, token);
  registerListMyEvents(server, token);
  registerUpdateDraft(server);
  registerCreateEventPrompt(server);
  registerResources(server);

  return server;
}

module.exports = { buildServer };
