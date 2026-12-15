const z = require('zod');
const { searchAddresses } = require('../ign');
const { ok, fail } = require('../results');

// Outil 1 : proposer de vraies adresses à partir de ce que dit l'utilisateur
function registerSearchAddress(server) {
  server.registerTool(
    'search_address',
    {
      title: 'Chercher une adresse',
      description:
        "Propose jusqu'à 5 adresses françaises réelles à partir d'un texte (« 10 rue de la paix paris »). " +
        "Faire choisir une proposition à l'utilisateur, puis passer son libellé exact dans address.",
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
            `Aucune adresse trouvée pour « ${query} ». Demander la rue et la ville, ` +
              'ou utiliser place pour un lieu en texte libre.',
            { addresses },
          );
        }
        const list = addresses.map((label, i) => `${i + 1}. ${label}`).join('\n');
        return ok(`Adresses trouvées :\n${list}`, { addresses });
      } catch (error) {
        console.error('search_address', error.message);
        return fail(
          'Le service de recherche d’adresse est indisponible. Réessayer, ou utiliser place.',
        );
      }
    },
  );
}

module.exports = { registerSearchAddress };
