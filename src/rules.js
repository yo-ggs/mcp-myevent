// Les règles d'un événement MyEvent, recopiées du backend (routes/events.js)
// et de l'app (CreateEventScreen.tsx). Si elles changent là-bas, les changer ici aussi.

// Nom : 32 caractères maximum (affiché sur 2 lignes de 16 dans l'app)
const TITLE_MAX = 32;

// Type personnalisé (« Autre » dans l'app) : 30 caractères maximum
const CUSTOM_TYPE_MAX = 30;

// Lieu en texte libre (« Chez moi ») : 100 caractères maximum
const PLACE_MAX = 100;

// Les types proposés dans l'app. Pour « Autre », l'app envoie le texte tapé par l'utilisateur.
const TYPES = [
  { value: 'anniv', label: 'Anniversaire' },
  { value: 'mariage', label: 'Mariage' },
  { value: 'apero', label: 'Apéro' },
  { value: 'concert', label: 'Concert' },
];

module.exports = { TITLE_MAX, CUSTOM_TYPE_MAX, PLACE_MAX, TYPES };
