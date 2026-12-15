const { eventSchema } = require('../eventSchema');
const { recap, isOnMap } = require('../recap');
const { ok } = require('../results');

// Outil 2 : vérifier un brouillon et renvoyer un récapitulatif, sans rien enregistrer.
// Si un champ est faux, le SDK refuse l'appel avec le message de Zod : l'IA corrige et rappelle.
function registerPreviewEvent(server) {
  server.registerTool(
    'preview_event',
    {
      title: "Prévisualiser l'événement",
      description:
        "Vérifie un brouillon d'événement et renvoie le récapitulatif. N'enregistre rien. " +
        "Montrer le récapitulatif en entier à l'utilisateur (avec l'avertissement carte s'il y en a un) " +
        'et attendre son accord avant create_event.',
      inputSchema: eventSchema,
      annotations: { readOnlyHint: true },
    },
    // Ici l'événement est déjà validé par Zod (champs nettoyés, showGuestList par défaut).
    // onMap servira à l'app pour afficher l'avertissement sur la carte récapitulative.
    async (event) =>
      ok(`Récapitulatif (rien n'est encore enregistré) :\n${recap(event)}`, {
        draft: event,
        onMap: isOnMap(event),
      }),
  );
}

module.exports = { registerPreviewEvent };
