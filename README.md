# mcp-myevent

Serveur **MCP** (Model Context Protocol) de MyEvent : il permet à n'importe quelle IA compatible MCP
(Claude, ChatGPT, Cursor, VS Code, LibreChat…) de créer un événement MyEvent en posant les bonnes
questions à l'utilisateur.

Il ne touche pas à la base de données : chaque action appelle l'API du backend
[backend-myevent](https://github.com/yo-ggs/backend-myevent) avec le token de l'utilisateur.

## Démarrer

```bash
yarn install
cp .env.example .env   # puis remplir BACKEND_URL
yarn dev               # relance tout seul à chaque modification (yarn start en production)
```

Le serveur répond sur `http://localhost:3001/mcp`. Le backend doit tourner.

## Scripts

| Commande     | Rôle                                                    |
| ------------ | ------------------------------------------------------- |
| `yarn start` | Démarre le serveur                                      |
| `yarn dev`   | Démarre et redémarre à chaque modification d'un fichier |
| `yarn test`  | Lance les tests Jest (sans backend ni internet)         |

## Ce que le serveur propose aux IA

| Type      | Nom                | Rôle                                                                    |
| --------- | ------------------ | ----------------------------------------------------------------------- |
| Outil     | `search_address`   | Propose 3 vraies adresses (service de l'IGN) ou un lieu libre           |
| Outil     | `preview_event`    | Vérifie un brouillon et renvoie le récapitulatif, sans rien enregistrer |
| Outil     | `create_event`     | Crée l'événement (`POST /events`)                                       |
| Outil     | `list_my_events`   | Liste les événements de l'utilisateur (`GET /events/me`)                |
| Outil     | `update_draft`     | Enregistre un brouillon incomplet, champ par champ (formulaire en direct) |
| Prompt    | `creer-evenement`  | Le scénario de questions à suivre                                       |
| Ressource | `myevent://types`  | Les types d'événement                                                   |
| Ressource | `myevent://regles` | Les règles des champs                                                   |

## Documentation

1. [MCP en bref](docs/01-mcp-en-bref.md) : le vocabulaire, en 5 minutes
2. [Architecture](docs/02-architecture.md) : qui parle à qui, et pourquoi ces choix
3. [Le code, fichier par fichier](docs/03-le-code.md)
4. [Tester](docs/04-tester.md) : Jest, MCP Inspector, avec un vrai token
5. [Brancher une IA](docs/05-brancher-une-ia.md) : Claude Code, VS Code, Cursor, LibreChat, Open WebUI…
6. [Déployer sur Render](docs/06-deployer-sur-render.md)

Workflow Git : `main` est protégée, chaque changement passe par une PR.
