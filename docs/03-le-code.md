# 3. Le code, fichier par fichier

```
src/
├── server.js          point d'entrée : charge le .env et démarre le serveur
├── app.js             le serveur HTTP : lit le token, sert /mcp
├── buildServer.js     assemble le serveur MCP : 5 outils, 1 prompt, 2 ressources
├── tools/
│   ├── searchAddress.js
│   ├── previewEvent.js
│   ├── createEvent.js
│   └── listMyEvents.js
├── prompt.js          le scénario de questions « creer-evenement »
├── resources.js       myevent://types et myevent://regles
├── eventSchema.js     le schéma Zod d'un événement (partagé par preview et create)
├── rules.js           les limites, recopiées du backend
├── recap.js           dates en français et récapitulatif
├── results.js         le format de réponse d'un outil
├── api.js             appels au backend avec le token
└── ign.js             recherche d'adresses à l'IGN
```

Pour suivre le chemin d'une requête : `server.js` → `app.js` → `buildServer.js` → un outil →
`api.js` → backend.

## `server.js` et `app.js` : le serveur HTTP

`server.js` ne fait que charger le `.env` et appeler `createApp().listen(port)`. Le vrai travail est
dans `app.js`, séparé pour que les tests puissent démarrer le serveur sur un port libre.

```js
const handler = createMcpHandler(({ requestInfo }) => buildServer(tokenFrom(requestInfo)));
const mcp = toNodeHandler(handler);
```

- `createMcpHandler` (paquet `@modelcontextprotocol/server`) reçoit une **fonction** : il l'appelle
  à chaque requête HTTP avec la requête reçue (`requestInfo`). On en tire le token et on construit
  un serveur MCP pour cet appelant. Il gère tout le protocole : les clients récents comme les
  anciens (SDK v1) passent par la même URL.
- `toNodeHandler` (paquet `@modelcontextprotocol/node`) adapte ce handler au module `http` de Node.
- `tokenFrom` transforme `Bearer abc123` en `abc123`.

Toute autre adresse que `/mcp` renvoie une petite phrase d'aide, pratique pour vérifier que le
serveur est en ligne.

## `buildServer.js` : l'assemblage

```js
const server = new McpServer(
  { name: 'myevent', title: 'MyEvent', version: '1.0.0' },
  { instructions },
);
registerCreateEvent(server, token);
```

- Le premier objet présente le serveur aux clients.
- `instructions` est envoyé à l'IA dès la connexion : le mode d'emploi en deux phrases.
- Chaque `registerXxx` ajoute un outil, le prompt ou les ressources. Seuls les outils qui appellent
  le backend reçoivent le token.

## Les outils (`src/tools/`)

Chaque fichier appelle `server.registerTool(nom, description, fonction)` :

```js
server.registerTool(
  'create_event',
  {
    title: 'Créer un événement MyEvent',      // nom affiché aux humains
    description: "Crée l'événement…",         // ce que lit le modèle pour décider
    inputSchema: eventSchema,                 // les champs attendus (Zod)
    annotations: { readOnlyHint: false },     // « modifie des données »
  },
  async (event) => { … },                     // reçoit les arguments DÉJÀ validés
);
```

Si les arguments ne respectent pas le schéma, **le SDK refuse l'appel avant d'exécuter la
fonction** et renvoie le message de Zod à l'IA (`isError: true`). L'IA le lit et corrige seule.

| Outil            | Appelle          | Particularité                                                                                                           |
| ---------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `search_address` | IGN (`ign.js`)   | Pas de token. 3 adresses + rappel du choix « lieu libre ». Annoté `openWorldHint` : sort vers un service extérieur.     |
| `preview_event`  | rien             | N'écrit rien. Renvoie le récapitulatif, le brouillon nettoyé (`structuredContent.draft`) et `onMap`.                    |
| `create_event`   | `POST /events`   | Renvoie l'erreur du backend telle quelle si la création est refusée. Rappelle l'avertissement carte pour un lieu libre. |
| `list_my_events` | `GET /events/me` | Ne garde que id, nom, date, rôle et statut, pour ne pas noyer l'IA.                                                     |
| `update_draft`   | rien             | N'écrit rien. Brouillon **incomplet** accepté : chaque champ est vérifié seul (`structuredContent` : `draft` valide, `errors`, `missing`). |

### `update_draft` : remplir un formulaire en direct

L'assistant vocal de l'app remplit le formulaire de création **pendant** la discussion. Il lui faut donc
un brouillon partiel, ce que `preview_event` refuse (il exige un événement complet). `update_draft` :

- accepte chaque champ en facultatif et peu typé (`z.string().optional()`), pour qu'**un champ faux
  n'empêche pas d'enregistrer les autres** : le SDK refuserait sinon tout l'appel ;
- vérifie ensuite chaque champ avec la règle de `eventSchema` (`eventSchema.shape.title.safeParse(…)`),
  plus « date à venir » ;
- renvoie les champs valides, les erreurs par champ et les champs obligatoires qui manquent.

L'IA doit envoyer **tous** les champs connus à chaque appel (c'est dans la description de l'outil) :
le serveur ne garde rien entre deux appels.

### À quoi sert `list_my_events` ?

Ce n'est pas nécessaire pour créer un événement. Il donne à l'IA la **mémoire de ce qui existe
déjà** :

- répondre à « Quels sont mes événements ? » ou « Qu'est-ce que j'ai samedi ? » ;
- éviter un doublon : « Tu as déjà un “Anniv de Léa” le 15 juin, on en crée un autre ? » ;
- vérifier après `create_event` que l'événement est bien là.

C'est aussi l'outil le plus simple du serveur (lecture seule, pas d'argument) : le premier à
essayer dans MCP Inspector pour voir le circuit complet, token compris.

### Adresse exacte ou lieu libre : la carte

Sur place, l'utilisateur a deux choix :

- **une adresse exacte**, choisie parmi les 3 propositions de `search_address`. Elle part dans
  `address` ; le backend la géocode et l'événement **apparaît sur la carte** ;
- **un lieu libre** (« Chez moi », « À définir »…). Il part dans `place` ; pas de coordonnées, donc
  l'événement **n'apparaît pas sur la carte**.

L'utilisateur est prévenu à chaque étape, avec le même texte (`NO_MAP_WARNING` dans `rules.js`) :

1. `search_address` demande à l'IA de proposer le lieu libre et de donner l'avertissement s'il est
   choisi (même quand aucune adresse n'est trouvée ou que l'IGN est en panne) ;
2. le récapitulatif de `preview_event` se termine par l'avertissement ;
3. `create_event` le rappelle après la création.

`onMap` (`true` / `false`) est aussi renvoyé dans `structuredContent`, pour que l'app affiche
l'avertissement sur la carte récapitulative. L'adresse peut être ajoutée plus tard depuis l'écran
de modification (`PUT /events/:id` la géocode).

### La réponse d'un outil (`results.js`)

```js
{ content: [{ type: 'text', text: '…' }], structuredContent: { … }, isError: true }
```

- `content` : le texte que lit le modèle. C'est ce qui compte pour les IA ;
- `structuredContent` : les mêmes infos sous forme d'objet, pratique pour un programme
  (l'assistant de l'app lira `draft` pour afficher la carte récapitulative) ;
- `isError` : l'outil a échoué. Ce n'est pas un plantage : l'IA reçoit le message et réagit.

`ok(text, data)` et `fail(text)` fabriquent ces objets.

## `eventSchema.js` : le contrat d'un événement

Un `z.object` avec un `.describe()` sur chaque champ : ces descriptions arrivent dans le JSON
Schema que lit l'IA. Points à noter :

- `z.iso.datetime({ offset: true })` accepte `2027-01-10T18:00:00+01:00`. Sans `offset: true`,
  seules les dates en UTC (finissant par `Z`) passeraient, alors que l'IA donne souvent l'heure
  française. Le backend accepte les deux ;
- `showGuestList` vaut `true` par défaut, comme dans l'app ;
- `.transform(knownType)` sur `type` : une IA écrit parfois `apéro` ou `Apéro` au lieu de `apero`.
  Sans ça, l'événement aurait un type libre en double, rangé dans « Autre » sur l'écran Explorer.
  Le JSON Schema que voit l'IA ne change pas (le SDK montre l'entrée, avant la transformation) ;
- `.superRefine()` ajoute les règles qui concernent **plusieurs champs** : adresse ou lieu si sur
  place, lien si en ligne, date à venir.

## `prompt.js` : le scénario de questions

`server.registerPrompt('creer-evenement', …)` renvoie un message prêt à l'emploi qui dit à l'IA
quelles questions poser, dans quel ordre, et quand appeler les outils. Il est construit à chaque
demande, ce qui permet d'y mettre **la date du jour** (sinon l'IA ne sait pas ce que veut dire
« samedi prochain »). Argument facultatif : `idee` (« un apéro vendredi »).

## `resources.js` : les documents en lecture

`server.registerResource(nom, uri, infos, fonction)` : la fonction renvoie le contenu quand un
client lit `myevent://types` ou `myevent://regles`. Les deux sont générés à partir de `rules.js`,
donc toujours à jour avec le schéma.

## `api.js` : la porte vers le backend

`callBackend(chemin, token, { method, body })` fait un `fetch` vers `BACKEND_URL` avec le header
`Authorization`, et renvoie la réponse JSON du backend (`{ result, … }`). Si le backend ne répond
pas, elle renvoie `{ result: false, error: 'Backend injoignable : …' }` au lieu de planter : l'IA
peut prévenir l'utilisateur.

## Ajouter un outil

1. Créer `src/tools/monOutil.js` sur le modèle de `listMyEvents.js`.
2. L'enregistrer dans `buildServer.js` (avec `token` s'il appelle le backend).
3. Ajouter ses tests dans `tests/server.test.js`, et son nom dans le test « liste les outils ».
4. Le décrire dans le tableau du README.

Soigner la **description** : c'est elle qui dit au modèle quand utiliser l'outil.
