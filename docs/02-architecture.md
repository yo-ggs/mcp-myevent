# 2. Architecture

Le serveur MCP est une **fine couche au-dessus de l'API REST** de MyEvent. Il ne contient aucune
règle métier importante et n'accède pas à MongoDB : il traduit l'API en outils pour les IA.

```mermaid
flowchart LR
    subgraph IA["Les IA (clients MCP)"]
        CC[Claude Code]
        VS[VS Code / Cursor]
        LC[LibreChat / Open WebUI]
        APP["Assistant de l'app MyEvent<br/>(backend + LLM)"]
    end

    MCP["<b>mcp-myevent</b><br/>/mcp"]
    IGN[(IGN<br/>adresses)]
    BACK["<b>backend-myevent</b><br/>POST /events<br/>GET /events/me"]
    DB[(MongoDB)]

    CC & VS & LC & APP -- "HTTP + Authorization: Bearer token" --> MCP
    MCP -- search_address --> IGN
    MCP -- "même token" --> BACK
    BACK --> DB
```

## Le trajet du token

1. L'utilisateur se connecte à MyEvent (`POST /users/signin`) et obtient son **token**.
2. Le client MCP envoie ce token dans le header `Authorization: Bearer <token>` de chaque requête.
3. Le serveur MCP le lit (`src/app.js`) et le donne aux outils qui en ont besoin
   (`create_event`, `list_my_events`).
4. Ces outils le renvoient tel quel au backend (`src/api.js`), qui vérifie s'il est valide.

Le serveur MCP **ne vérifie rien lui-même** : un faux token donne simplement la réponse 401 du
backend (« Tu dois être connecté… »), que l'IA transmet à l'utilisateur. Ainsi, l'IA ne peut faire
que ce que l'utilisateur a le droit de faire dans l'app.

## Les choix et leurs raisons

| Choix                                                    | Pourquoi                                                                                                                                                                                            |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Un dépôt séparé** du backend                           | Le rôle d'un serveur MCP se voit clairement ; il se déploie et se teste seul ; brancher une IA ne demande pas de toucher au backend.                                                                |
| **Appeler l'API REST**, pas MongoDB                      | Aucune logique dupliquée : validation, géocodage, création du participant « organisateur »… restent dans le backend, déjà testé.                                                                    |
| **CommonJS** (`require`)                                 | Comme le backend. Le SDK MCP v2 fonctionne avec `require` comme avec `import` (vérifié).                                                                                                            |
| **`node:http`** plutôt qu'Express                        | On n'a qu'une seule route (`/mcp`) : Express n'apporte rien. Et `createMcpExpressApp()` refuse par défaut (403) les requêtes qui n'arrivent pas sur `localhost`, ce qui bloquerait tout sur Render. |
| **Un serveur MCP neuf par requête** (`createMcpHandler`) | Chaque requête HTTP a son propre serveur, construit avec le token de l'appelant : impossible de mélanger les utilisateurs. Pas de session à garder en mémoire.                                      |
| **Zod** pour les schémas                                 | Un seul schéma sert deux fois : le SDK le convertit en JSON Schema pour l'IA, puis valide chaque appel avant d'exécuter l'outil.                                                                    |
| **`preview_event` séparé de `create_event`**             | L'IA montre toujours un récapitulatif avant d'écrire dans la base. L'assistant de l'app pourra n'utiliser que `preview_event` et créer l'événement au tap sur « Créer ».                            |

## Deux validations, c'est voulu

Un événement est vérifié **deux fois** :

1. par le serveur MCP (Zod, `src/eventSchema.js`) : pour que l'IA reçoive tout de suite un message
   précis (« En ligne : indiquer onlineUrl ») et corrige seule ;
2. par le backend (`routes/events.js`) : la vraie barrière, qui protège la base quel que soit
   l'appelant (app, IA, Postman…).

Les limites (32 caractères pour le nom, etc.) sont recopiées dans `src/rules.js`. **Si le backend
change une règle, il faut la changer là aussi.** Le serveur MCP ajoute une seule règle à lui :
pas de date passée.

## Ce qui reste à faire (hors de ce dépôt)

- **Backend** : la route `POST /ai/event-assistant`, qui joue le rôle de client MCP + LLM pour l'app.
- **Front** : le choix « manuel / avec l'assistant » et l'écran de chat avec la carte récapitulative.
- **Bonus** : OAuth, pour brancher les connecteurs claude.ai et ChatGPT (ils demandent un vrai
  écran de connexion au lieu d'un token collé à la main).
