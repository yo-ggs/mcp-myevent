const { TYPES, NO_MAP_WARNING } = require('./rules');

// « dimanche 10 janvier 2027 à 18:00 », toujours à l'heure de Paris
function formatDate(date) {
  return new Date(date).toLocaleString('fr-FR', {
    timeZone: 'Europe/Paris',
    dateStyle: 'full',
    timeStyle: 'short',
  });
}

// 'anniv' → 'Anniversaire' ; un type libre reste tel quel
function typeLabel(type) {
  return TYPES.find((t) => t.value === type)?.label ?? type;
}

// Sur place avec une adresse exacte : le backend la géocode, l'événement est sur la carte
function isOnMap(event) {
  return event.format === 'inPerson' && Boolean(event.address);
}

// Sur place avec un lieu libre (« Chez moi », « À définir ») : pas de carte, il faut prévenir
function needsNoMapWarning(event) {
  return event.format === 'inPerson' && !event.address;
}

// Où se passe l'événement, en une ligne
function where(event) {
  if (event.format === 'virtual') return `En ligne : ${event.onlineUrl}`;
  if (event.address) return `Sur place : ${event.address}`;
  return `Sur place : ${event.place} (lieu libre)`;
}

// Le récapitulatif montré à l'utilisateur avant la création
function recap(event) {
  return [
    `Nom : ${event.title}`,
    // Ligne retirée par le filter() quand il n'y a pas de description
    event.description ? `Description : ${event.description}` : null,
    `Type : ${typeLabel(event.type)}`,
    `Date : ${formatDate(event.date)}`,
    where(event),
    `Visibilité : ${event.visibility === 'public' ? 'public (visible dans Explorer)' : 'privé (sur invitation)'}`,
    `Liste des invités visible : ${event.showGuestList ? 'oui' : 'non'}`,
    // Ligne retirée par le filter() quand l'événement a une adresse exacte ou est en ligne
    needsNoMapWarning(event) ? `\n${NO_MAP_WARNING}` : null,
  ]
    .filter((line) => line !== null)
    .join('\n');
}

module.exports = { formatDate, recap, isOnMap, needsNoMapWarning };
