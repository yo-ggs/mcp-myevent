// Les règles d'un événement MyEvent, recopiées du backend (routes/events.js)
// et de l'app (CreateEventScreen.tsx). Si elles changent là-bas, les changer ici aussi.

// Nom : 32 caractères maximum (affiché sur 2 lignes de 16 dans l'app)
const TITLE_MAX = 32;

// Type personnalisé (« Autre » dans l'app) : 30 caractères maximum
const CUSTOM_TYPE_MAX = 30;

// Lieu en texte libre (« Chez moi ») : 100 caractères maximum
const PLACE_MAX = 100;

// Description (facultative) : 1000 caractères maximum
const DESCRIPTION_MAX = 1000;

// Nombre d'adresses proposées par search_address
const ADDRESS_SUGGESTIONS = 3;

// Sur place sans adresse exacte (« Chez moi », « À définir ») : pas de coordonnées, donc pas de carte
const NO_MAP_WARNING =
  "Attention : sans adresse exacte, l'événement n'apparaîtra pas sur la carte. " +
  "L'adresse pourra être ajoutée plus tard en modifiant l'événement.";

// Les types proposés dans l'app. Pour « Autre », l'app envoie le texte tapé par l'utilisateur.
const TYPES = [
  { value: 'anniv', label: 'Anniversaire' },
  { value: 'mariage', label: 'Mariage' },
  { value: 'apero', label: 'Apéro' },
  { value: 'concert', label: 'Concert' },
];

module.exports = {
  TITLE_MAX,
  DESCRIPTION_MAX,
  CUSTOM_TYPE_MAX,
  PLACE_MAX,
  ADDRESS_SUGGESTIONS,
  NO_MAP_WARNING,
  TYPES,
};
