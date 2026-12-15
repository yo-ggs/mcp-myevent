const { ADDRESS_SUGGESTIONS } = require('./rules');

// Recherche d'adresses avec le service de l'IGN : le même que l'app (suggestions)
// et le backend (coordonnées pour la carte). Gratuit et sans clé.
async function searchAddresses(query) {
  const url = new URL('https://data.geopf.fr/geocodage/search');
  url.searchParams.set('q', query);
  url.searchParams.set('limit', String(ADDRESS_SUGGESTIONS));
  url.searchParams.set('autocomplete', '1');

  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) {
    throw new Error(`IGN HTTP ${response.status}`);
  }
  const data = await response.json();

  // On garde seulement le libellé complet : « 10 Rue de la Paix 75002 Paris »
  return (data.features ?? []).map((feature) => feature.properties.label);
}

module.exports = { searchAddresses };
