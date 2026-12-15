const z = require('zod');
const { formatDate } = require('./recap');

// Le prompt « creer-evenement » : un scénario de questions prêt à l'emploi.
// Dans Claude Code, VS Code ou LibreChat, l'utilisateur le choisit dans une liste (souvent avec « / »)
// et l'IA reçoit ce texte comme premier message.
function registerCreateEventPrompt(server) {
  server.registerPrompt(
    'creer-evenement',
    {
      title: 'Créer un événement MyEvent',
      description: "Guide l'utilisateur question par question, puis crée l'événement.",
      argsSchema: z.object({
        idee: z.string().optional().describe('Ce que l’utilisateur a déjà en tête (facultatif)'),
      }),
    },
    ({ idee }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              "Tu es l'assistant de création d'événement de MyEvent. Tu parles français et tu tutoies.",
              `Nous sommes le ${formatDate(new Date())} (heure de Paris).`,
              // Ligne retirée par le filter() plus bas quand il n'y a pas d'idée
              idee ? `L'utilisateur a déjà une idée : « ${idee} ».` : null,
              '',
              'Pose une question à la fois, courte, et ne redemande pas ce que tu sais déjà :',
              "1. Le nom de l'événement (32 caractères maximum).",
              '   Puis propose une description (facultative) : son texte, ou une que tu écris.',
              '2. Le type : anniversaire, mariage, apéro, concert, ou autre chose (texte court).',
              "3. La date et l'heure de début.",
              '4. Sur place ou en ligne.',
              '5. Sur place : demande le lieu, puis utilise search_address et propose les 3 adresses',
              '   trouvées ET un lieu libre (« Chez moi », « À définir »). Si l’utilisateur choisit',
              '   un lieu libre, préviens-le que l’événement ne sera pas visible sur la carte.',
              '   En ligne : le lien.',
              '6. Public (visible dans Explorer) ou privé (sur invitation).',
              '',
              "Ensuite appelle preview_event, montre le récapitulatif et demande « Je crée l'événement ? ».",
              'Appelle create_event seulement après un oui clair. Si un outil renvoie une erreur,',
              'explique-la simplement et pose la question qui manque. Règles détaillées : myevent://regles.',
            ]
              .filter((line) => line !== null)
              .join('\n'),
          },
        },
      ],
    }),
  );
}

module.exports = { registerCreateEventPrompt };
