# 1. MCP en bref

**MCP (Model Context Protocol)** est un protocole standard qui permet à une IA d'utiliser des
outils extérieurs. C'est un peu « l'USB des IA » : on écrit un serveur MCP une fois, et toutes les
IA compatibles peuvent s'y brancher, sans code spécifique à chacune.

Sans MCP, il faudrait écrire une intégration pour Claude, une autre pour ChatGPT, une autre pour
Mistral… Avec MCP, on décrit nos outils une seule fois, dans un format que toutes comprennent.

## Les 3 acteurs

| Acteur          | Rôle                                                               | Chez nous                                            |
| --------------- | ------------------------------------------------------------------ | ---------------------------------------------------- |
| **Hôte**        | L'application où l'utilisateur parle à l'IA                        | Claude Code, VS Code, LibreChat, l'app MyEvent…      |
| **Client MCP**  | La partie de l'hôte qui se connecte au serveur MCP                 | Intégré à l'hôte (ou `@modelcontextprotocol/client`) |
| **Serveur MCP** | Le programme qui propose des outils, des prompts et des ressources | **ce dépôt**                                         |

Le **modèle** (Claude, GPT, Mistral…) ne parle jamais directement au serveur MCP. Il dit à l'hôte
« je veux appeler `search_address` avec tel texte », et c'est le client MCP de l'hôte qui fait
l'appel, puis rend le résultat au modèle.

## Les 3 briques qu'un serveur peut proposer

| Brique           | Qui décide de l'utiliser ?                       | Exemple chez nous                            |
| ---------------- | ------------------------------------------------ | -------------------------------------------- |
| **Outil** (tool) | Le modèle, quand il en a besoin                  | `create_event`, `search_address`…            |
| **Prompt**       | L'utilisateur, en le choisissant dans une liste  | `creer-evenement` : le scénario de questions |
| **Ressource**    | L'hôte ou l'utilisateur, pour donner du contexte | `myevent://regles` : les règles des champs   |

Un **outil** se décrit avec :

- un **nom** et une **description** : c'est ce que lit le modèle pour savoir quand l'utiliser.
  La description compte autant que le code ;
- un **schéma d'entrée** (JSON Schema) : la liste des champs attendus. Chez nous il est écrit avec
  Zod, et le SDK le convertit ;
- des **annotations** : des indices pour l'hôte. `readOnlyHint: false` sur `create_event` dit
  « cet outil modifie des données » : la plupart des hôtes demandent alors confirmation à
  l'utilisateur avant de l'exécuter.

## Le transport : comment les messages voyagent

Les messages MCP sont du **JSON-RPC** (des objets JSON `{ method, params }`). Deux transports :

- **stdio** : l'hôte lance le serveur comme un programme sur la même machine et lui parle par
  l'entrée/sortie standard. Pratique en local, impossible pour une app mobile ;
- **Streamable HTTP** : le serveur est une URL (`https://…/mcp`) et chaque message est une
  requête HTTP POST. **C'est celui qu'on utilise** : un seul serveur en ligne pour toutes les IA,
  et le token passe dans le header `Authorization`, comme pour le backend.

## Une conversation type

```mermaid
sequenceDiagram
    actor U as Utilisateur
    participant H as Hôte + modèle (ex. Claude Code)
    participant S as Serveur MCP (ce dépôt)
    participant B as Backend MyEvent

    H->>S: tools/list
    S-->>H: search_address, preview_event, create_event, list_my_events
    U->>H: « Crée l'anniv de Léa samedi 19h chez moi »
    H->>U: « Public ou privé ? »
    U->>H: « Privé »
    H->>S: tools/call preview_event {…}
    S-->>H: Récapitulatif
    H->>U: Récapitulatif + « Je crée l'événement ? »
    U->>H: « Oui »
    H->>S: tools/call create_event {…} (token dans le header)
    S->>B: POST /events (même token)
    B-->>S: { result: true, event }
    S-->>H: « Événement créé »
    H->>U: « C'est fait ! »
```

## Pour aller plus loin

- La documentation officielle : <https://modelcontextprotocol.io>
- Le SDK TypeScript (utilisé ici en JavaScript) : <https://github.com/modelcontextprotocol/typescript-sdk>
