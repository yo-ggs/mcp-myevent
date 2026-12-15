const { eventSchema } = require('../eventSchema');
const { callBackend } = require('../api');
const { needsNoMapWarning } = require('../recap');
const { NO_MAP_WARNING } = require('../rules');
const { ok, fail } = require('../results');

// Outil 3 : créer l'événement pour de vrai, avec la route POST /events du backend.
// Le backend revérifie tout, géocode l'adresse et ajoute l'utilisateur comme organisateur.
function registerCreateEvent(server, token) {
  server.registerTool(
    'create_event',
    {
      title: 'Créer un événement MyEvent',
      description:
        "Crée l'événement dans MyEvent. Appeler seulement après preview_event " +
        "et l'accord explicite de l'utilisateur sur le récapitulatif. Sur place sans adresse exacte " +
        "(place) : l'utilisateur doit avoir été prévenu que l'événement ne sera pas sur la carte.",
      inputSchema: eventSchema,
      // Écrit dans la base : les clients MCP demandent une confirmation avant de l'exécuter
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
    },
    async (event) => {
      const data = await callBackend('/events', token, { method: 'POST', body: event });
      if (!data.result) {
        return fail(`Création refusée : ${data.error}`);
      }

      const created = `Événement « ${data.event.title} » créé (id : ${data.event._id}).`;
      // On rappelle l'avertissement : l'utilisateur pourra ajouter une adresse plus tard
      const text = needsNoMapWarning(event) ? `${created}\n${NO_MAP_WARNING}` : created;

      return ok(text, {
        eventId: data.event._id,
        title: data.event.title,
        // Le backend n'enregistre une position (location) que pour une adresse exacte
        onMap: Boolean(data.event.location),
      });
    },
  );
}

module.exports = { registerCreateEvent };
