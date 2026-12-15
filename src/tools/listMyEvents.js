const { callBackend } = require('../api');
const { formatDate } = require('../recap');
const { ok, fail } = require('../results');

// Outil 4 : lister les événements de l'utilisateur (organisés, rejoints, invitations)
// avec la route GET /events/me du backend.
function registerListMyEvents(server, token) {
  server.registerTool(
    'list_my_events',
    {
      title: 'Lister mes événements',
      description:
        "Liste les événements de l'utilisateur connecté (organisés, rejoints ou en invitation), " +
        'du plus proche au plus lointain.',
      annotations: { readOnlyHint: true },
    },
    async () => {
      const data = await callBackend('/events/me', token);
      if (!data.result) {
        return fail(data.error);
      }
      if (data.events.length === 0) {
        return ok("L'utilisateur n'a encore aucun événement.", { events: [] });
      }

      // Une ligne par événement, et seulement les champs utiles à l'IA
      const events = data.events.map((event) => ({
        id: event._id,
        title: event.title,
        date: event.date,
        role: event.myRole,
        status: event.myStatus,
      }));
      const list = events
        .map((e) => `- ${e.title} · ${formatDate(e.date)} · ${e.role} (${e.status}) · id ${e.id}`)
        .join('\n');
      return ok(`Événements de l'utilisateur :\n${list}`, { events });
    },
  );
}

module.exports = { registerListMyEvents };
