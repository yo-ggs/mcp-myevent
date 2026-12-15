# 4. Tester

Trois niveaux, du plus rapide au plus réaliste.

## 1. Les tests Jest (sans backend ni internet)

```bash
yarn test
```

- `tests/api.test.js` : `callBackend` envoie bien le token et le JSON, et gère un backend éteint.
- `tests/server.test.js` : **un vrai client MCP** (`@modelcontextprotocol/client`) parle au vrai
  serveur en HTTP, avec le token `TOKEN-TEST`, comme le ferait une IA. Seuls le backend
  (`src/api.js`) et l'IGN (`src/ign.js`) sont remplacés par des faux avec `jest.mock`.

Ils vérifient les 4 outils (cas qui marchent et erreurs), le prompt et les ressources. À lancer
avant chaque PR.

## 2. MCP Inspector : voir le serveur comme une IA le voit

MCP Inspector est l'outil officiel pour tester un serveur MCP à la main, sans IA.

**Avant tout**, il faut un token MyEvent. Backend lancé, se connecter avec un compte de test
(Postman, Thunder Client ou curl) :

```bash
curl -X POST http://localhost:3000/users/signin \
  -H "Content-Type: application/json" \
  -d '{"email":"test@myevent.fr","password":"motdepasse"}'
```

La réponse contient `"token": "…"` : c'est lui qu'on donnera au serveur MCP.

Puis, dans deux terminaux :

```bash
yarn dev                                # terminal 1 : le serveur MCP
npx @modelcontextprotocol/inspector     # terminal 2 : ouvre l'Inspector dans le navigateur
```

Dans l'Inspector :

1. **Transport Type** : `Streamable HTTP` ;
2. **URL** : `http://localhost:3001/mcp` ;
3. dans **Authentication** (ou Headers), ajouter le header `Authorization` = `Bearer <token>` ;
4. **Connect**, puis les onglets **Tools**, **Prompts** et **Resources** : on voit ce que voit
   l'IA, et on peut appeler chaque outil avec un formulaire.

### Version ligne de commande

Pratique pour un test rapide (commandes vérifiées avec l'Inspector 2.19) :

```bash
# Lister les outils
npx @modelcontextprotocol/inspector --cli http://localhost:3001/mcp --transport http \
  --header "Authorization: Bearer <token>" --method tools/list

# Appeler un outil
npx @modelcontextprotocol/inspector --cli http://localhost:3001/mcp --transport http \
  --header "Authorization: Bearer <token>" --method tools/call --tool-name list_my_events

# Avec des arguments
npx @modelcontextprotocol/inspector --cli http://localhost:3001/mcp --transport http \
  --header "Authorization: Bearer <token>" --method tools/call --tool-name search_address \
  --tool-arg "query=10 rue de la paix paris"
```

Avec un faux token, `list_my_events` doit répondre « Tu dois être connecté pour consulter tes
événements. » : c'est le message du backend, preuve que le token fait tout le trajet.

## 3. Avec une vraie IA

Voir [Brancher une IA](05-brancher-une-ia.md). Scénario de recette à dérouler à chaque version :

1. « Crée un anniversaire samedi prochain à 19h chez moi, privé » → l'IA pose les questions
   manquantes, appelle `preview_event`, montre le récapitulatif et **attend votre accord**.
2. Répondre « oui » → l'événement apparaît dans l'app.
3. Donner une adresse vague (« rue de la paix ») → l'IA appelle `search_address`, propose 3
   adresses **et** un lieu libre. Choisir une adresse → pas d'avertissement. Choisir « À définir »
   → l'IA prévient que l'événement ne sera pas sur la carte, et le récapitulatif aussi.
4. Demander un événement en ligne sans lien → l'IA demande le lien.
5. « Quels sont mes événements ? » → `list_my_events`.

**Attention** : ces tests créent de vrais événements. Utiliser un compte de test et les supprimer
ensuite.
