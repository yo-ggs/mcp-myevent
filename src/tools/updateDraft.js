const z = require('zod');
const { eventSchema } = require('../eventSchema');
const { NO_MAP_WARNING } = require('../rules');
const { ok } = require('../results');

// Les champs d'un événement, avec leur nom lisible (pour les messages à l'IA)
const LABELS = {
  title: 'nom',
  description: 'description',
  type: 'type',
  date: 'date et heure',
  format: 'sur place ou en ligne',
  address: 'adresse exacte',
  place: 'lieu libre',
  onlineUrl: 'lien',
  visibility: 'public ou privé',
  showGuestList: 'liste des invités visible',
};

// Ici chaque champ est facultatif et peu typé : un champ faux ne doit pas faire refuser tout l'appel.
// Chaque champ est ensuite vérifié seul, avec la règle de eventSchema.
const draftInput = z.object(
  Object.fromEntries(
    Object.keys(LABELS).map((field) => {
      const base = field === 'showGuestList' ? z.boolean() : z.string();
      return [field, base.optional().describe(eventSchema.shape[field].description)];
    }),
  ),
);

// Vérifie un champ seul. Renvoie { value } si valide, sinon { error }.
function checkField(field, value) {
  const result = eventSchema.shape[field].safeParse(value);
  if (!result.success) return { error: result.error.issues[0].message };
  if (field === 'date' && Date.parse(result.data) <= Date.now()) {
    return { error: 'date passée : demander une date à venir' };
  }
  return { value: result.data };
}

// Les champs obligatoires qui manquent encore, d'après les champs valides
function missingFields(draft) {
  const missing = ['title', 'type', 'date', 'format', 'visibility'].filter((f) => !(f in draft));
  if (draft.format === 'inPerson' && !draft.address && !draft.place) missing.push('address');
  if (draft.format === 'virtual' && !draft.onlineUrl) missing.push('onlineUrl');
  return missing;
}

const list = (fields) => fields.map((field) => LABELS[field]).join(', ');

// Outil 5 : enregistrer le brouillon au fur et à mesure de la discussion, sans rien créer.
// L'app s'en sert pour remplir son formulaire en direct : chaque champ valide s'affiche tout de suite.
function registerUpdateDraft(server) {
  server.registerTool(
    'update_draft',
    {
      title: 'Mettre à jour le brouillon',
      description:
        "Enregistre le brouillon d'événement au fur et à mesure, sans rien créer. Appeler dès que " +
        "l'utilisateur donne une info, avec TOUS les champs connus (pas seulement le nouveau). " +
        'Chaque champ est vérifié seul : la réponse dit lesquels sont valides, à corriger ou manquants.',
      inputSchema: draftInput,
      annotations: { readOnlyHint: true },
    },
    async (input) => {
      const draft = {};
      const errors = {};
      for (const [field, value] of Object.entries(input)) {
        if (value === undefined) continue;
        const checked = checkField(field, value);
        if ('value' in checked) draft[field] = checked.value;
        else errors[field] = checked.error;
      }
      const missing = missingFields(draft);

      const lines = [
        `Brouillon mis à jour (rien n'est créé). Valides : ${list(Object.keys(draft)) || 'aucun'}.`,
      ];
      for (const [field, error] of Object.entries(errors)) {
        lines.push(`À corriger : ${LABELS[field]} (${error}).`);
      }
      lines.push(
        missing.length
          ? `Il manque : ${list(missing)}.`
          : 'Tous les champs obligatoires sont remplis.',
      );
      if (draft.format === 'inPerson' && draft.place && !draft.address) lines.push(NO_MAP_WARNING);

      return ok(lines.join('\n'), { draft, errors, missing });
    },
  );
}

module.exports = { registerUpdateDraft };
