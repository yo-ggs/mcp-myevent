const { TITLE_MAX, CUSTOM_TYPE_MAX, PLACE_MAX, TYPES } = require('./rules');

// Les ressources : des documents en lecture que l'IA (ou l'utilisateur) peut consulter.
// Chacune a une adresse (URI) qui commence par myevent://
function registerResources(server) {
  server.registerResource(
    'types',
    'myevent://types',
    {
      title: "Types d'événement",
      description: "Les types proposés dans l'app, et la règle pour un type libre",
      mimeType: 'application/json',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          text: JSON.stringify(
            {
              types: TYPES,
              typeLibre: `Tout autre texte court (${CUSTOM_TYPE_MAX} caractères maximum)`,
            },
            null,
            2,
          ),
        },
      ],
    }),
  );

  server.registerResource(
    'regles',
    'myevent://regles',
    {
      title: "Règles d'un événement",
      description: 'Champs obligatoires et limites, les mêmes que le backend',
      mimeType: 'text/markdown',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          text: [
            "# Règles d'un événement MyEvent",
            '',
            `- Nom : obligatoire, ${TITLE_MAX} caractères maximum.`,
            `- Type : anniv, mariage, apero, concert, ou un texte libre de ${CUSTOM_TYPE_MAX} caractères maximum.`,
            '- Date : obligatoire, à venir, au format ISO avec fuseau (2027-01-10T18:00:00+01:00).',
            '- Format : inPerson (sur place) ou virtual (en ligne).',
            '- Sur place : address (adresse exacte choisie parmi les propositions de search_address,',
            "  l'événement apparaît sur la carte) ou place (lieu libre comme « Chez moi » ou",
            `  « À définir », ${PLACE_MAX} caractères maximum, l'événement n'apparaît PAS sur la carte :`,
            "  toujours prévenir l'utilisateur).",
            '- En ligne : onlineUrl obligatoire.',
            '- Visibilité : public (visible dans Explorer) ou private (sur invitation).',
            '- Liste des invités visible : oui par défaut.',
            "- La photo de couverture s'ajoute ensuite dans l'app.",
          ].join('\n'),
        },
      ],
    }),
  );
}

module.exports = { registerResources };
