// Le format de réponse d'un outil MCP :
// - content : ce que l'IA lit (du texte ici)
// - structuredContent : les mêmes infos en objet, pratique pour un programme (l'assistant de l'app)
// - isError : true quand l'outil a échoué ; l'IA lit le message et peut corriger ou prévenir l'utilisateur

function ok(text, data) {
  return { content: [{ type: 'text', text }], ...(data && { structuredContent: data }) };
}

function fail(text) {
  return { isError: true, content: [{ type: 'text', text }] };
}

module.exports = { ok, fail };
