const z = require('zod');
const { searchAddresses } = require('../ign');
const { ADDRESS_SUGGESTIONS, NO_MAP_WARNING } = require('../rules');
const { ok, fail } = require('../results');

// Ce que l'IA doit toujours proposer en plus des adresses : un lieu libre, avec l'avertissement
const FREE_PLACE_CHOICE =
  'Proposer aussi un lieu libre (« Chez moi », « À définir »…), à passer dans place. ' +
  `Si l'utilisateur le choisit, lui dire : « ${NO_MAP_WARNING} »`;

// Outil 1 : proposer de vraies adresses à partir de ce que dit l'utilisateur
function registerSearchAddress(server) {
  server.registerTool(
    'search_address',
    {
      title: 'Chercher une adresse',
      description:
        `Propose ${ADDRESS_SUGGESTIONS} adresses françaises réelles à partir d'un texte ` +
        "(« 10 rue de la paix paris »). Montrer les propositions à l'utilisateur, plus le choix " +
        "d'un lieu libre. Adresse choisie → son libellé exact dans address ; lieu libre → place.",
      inputSchema: z.object({
        query: z
          .string()
          .trim()
          .min(3)
          .describe('Adresse ou début d’adresse tapée par l’utilisateur'),
      }),
      // Lecture seule, mais appelle un service extérieur (l'IGN)
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ query }) => {
      try {
        const addresses = await searchAddresses(query);
        if (addresses.length === 0) {
          return ok(
            `Aucune adresse trouvée pour « ${query} ». Demander la rue et la ville. ${FREE_PLACE_CHOICE}`,
            { addresses },
          );
        }
        const list = addresses.map((label, i) => `${i + 1}. ${label}`).join('\n');
        return ok(`Adresses trouvées :\n${list}\n\n${FREE_PLACE_CHOICE}`, { addresses });
      } catch (error) {
        console.error('search_address', error.message);
        return fail(
          `Le service de recherche d’adresse est indisponible. Réessayer plus tard. ${FREE_PLACE_CHOICE}`,
        );
      }
    },
  );
}

module.exports = { registerSearchAddress };
