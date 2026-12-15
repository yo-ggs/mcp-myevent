const z = require('zod');
const { TITLE_MAX, DESCRIPTION_MAX, CUSTOM_TYPE_MAX, PLACE_MAX, TYPES } = require('./rules');

// Sans accents ni majuscules : « Apéro » → « apero »
function plain(text) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// « Apéro », « APERO » ou « Anniversaire » → la valeur connue (apero, anniv) : sinon l'IA crée
// un type libre en double, rangé dans « Autre » sur l'écran Explorer. Les autres types restent tels quels.
function knownType(type) {
  const found = TYPES.find(
    ({ value, label }) => plain(type) === value || plain(type) === plain(label),
  );
  return found ? found.value : type;
}

// Le « contrat » d'un événement, partagé par preview_event et create_event.
// Le SDK MCP le transforme en JSON Schema pour l'IA (elle voit les champs et leurs descriptions),
// puis il vérifie chaque appel avec Zod AVANT d'exécuter l'outil.
const eventSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1)
      .max(TITLE_MAX)
      .describe(`Nom de l'événement (${TITLE_MAX} caractères maximum)`),
    description: z
      .string()
      .trim()
      .min(1)
      .max(DESCRIPTION_MAX)
      .optional()
      .describe(`Description facultative (${DESCRIPTION_MAX} caractères maximum)`),
    type: z
      .string()
      .trim()
      .min(1)
      .max(CUSTOM_TYPE_MAX)
      .describe(
        `anniv, mariage, apero ou concert ; sinon un type libre court (« Soirée jeux », ${CUSTOM_TYPE_MAX} caractères maximum)`,
      )
      .transform(knownType),
    date: z.iso
      .datetime({ offset: true })
      .describe('Date et heure de début, au format ISO avec fuseau : 2027-01-10T18:00:00+01:00'),
    format: z.enum(['inPerson', 'virtual']).describe('inPerson = sur place, virtual = en ligne'),
    address: z
      .string()
      .trim()
      .min(1)
      .optional()
      .describe(
        "Sur place : une adresse exacte proposée par search_address (l'événement apparaît sur la carte)",
      ),
    place: z
      .string()
      .trim()
      .min(1)
      .max(PLACE_MAX)
      .optional()
      .describe(
        'Sur place, sans adresse exacte : un lieu libre (« Chez moi », « À définir »). ' +
          "L'événement n'apparaîtra pas sur la carte : prévenir l'utilisateur",
      ),
    onlineUrl: z.url().optional().describe('En ligne : le lien de la visio ou du live'),
    visibility: z
      .enum(['public', 'private'])
      .describe('public = visible dans Explorer, private = sur invitation seulement'),
    showGuestList: z
      .boolean()
      .default(true)
      .describe('Liste des invités visible par les invités (true par défaut)'),
  })
  // Règles entre plusieurs champs : les mêmes que le backend, plus « pas de date passée »
  .superRefine((event, ctx) => {
    if (event.format === 'inPerson' && !event.address && !event.place) {
      ctx.addIssue({
        code: 'custom',
        path: ['address'],
        message: 'Sur place : indiquer address (adresse exacte) ou place (lieu en texte libre).',
      });
    }
    if (event.format === 'virtual' && !event.onlineUrl) {
      ctx.addIssue({
        code: 'custom',
        path: ['onlineUrl'],
        message: 'En ligne : indiquer onlineUrl.',
      });
    }
    if (Date.parse(event.date) <= Date.now()) {
      ctx.addIssue({
        code: 'custom',
        path: ['date'],
        message: "La date est passée : demander une date à venir à l'utilisateur.",
      });
    }
  });

module.exports = { eventSchema };
