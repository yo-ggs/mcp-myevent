const { TYPES } = require('./rules');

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

// Où se passe l'événement, en une ligne
function where(event) {
  if (event.format === 'virtual') return `En ligne : ${event.onlineUrl}`;
  return `Sur place : ${event.address ?? event.place}`;
}

// Le récapitulatif montré à l'utilisateur avant la création
function recap(event) {
  return [
    `Nom : ${event.title}`,
    `Type : ${typeLabel(event.type)}`,
    `Date : ${formatDate(event.date)}`,
    where(event),
    `Visibilité : ${event.visibility === 'public' ? 'public (visible dans Explorer)' : 'privé (sur invitation)'}`,
    `Liste des invités visible : ${event.showGuestList ? 'oui' : 'non'}`,
  ].join('\n');
}

module.exports = { formatDate, recap };
