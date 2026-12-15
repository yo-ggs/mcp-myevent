# 5. Brancher une IA

Toutes les IA ont besoin des deux mêmes informations :

- l'**URL** du serveur : `http://localhost:3001/mcp` en local, l'URL Render en production ;
- le **header** `Authorization: Bearer <token>`, avec le token MyEvent de l'utilisateur
  (voir [Tester](04-tester.md) pour l'obtenir).

Le token est personnel : il donne accès au compte MyEvent. Ne jamais le commiter ni le partager.

Les menus des clients changent souvent : si un réglage ne correspond plus, se fier à la
documentation du client.

## Claude Code

```bash
claude mcp add --transport http myevent http://localhost:3001/mcp \
  --header "Authorization: Bearer <token>"
```

Puis dans Claude Code : `/mcp` pour vérifier la connexion. Le prompt du serveur apparaît dans les
commandes (`/` puis « creer-evenement »).

## VS Code (GitHub Copilot, mode Agent)

Fichier `.vscode/mcp.json` dans un projet. Le token est demandé à l'ouverture au lieu d'être écrit
dans le fichier :

```json
{
  "inputs": [
    {
      "type": "promptString",
      "id": "myevent-token",
      "description": "Token MyEvent",
      "password": true
    }
  ],
  "servers": {
    "myevent": {
      "type": "http",
      "url": "http://localhost:3001/mcp",
      "headers": { "Authorization": "Bearer ${input:myevent-token}" }
    }
  }
}
```

## Cursor

Fichier `~/.cursor/mcp.json` (pour tous les projets) ou `.cursor/mcp.json` (un seul projet) :

```json
{
  "mcpServers": {
    "myevent": {
      "url": "http://localhost:3001/mcp",
      "headers": { "Authorization": "Bearer <token>" }
    }
  }
}
```

## Clients open source : choisir parmi des centaines de modèles

Ces clients se branchent sur **OpenRouter** (une seule clé pour Claude, GPT, Gemini, Mistral,
Llama, DeepSeek…) ou sur **Ollama** (modèles gratuits en local).

**LibreChat** (`librechat.yaml`) :

```yaml
mcpServers:
  myevent:
    type: streamable-http
    url: http://host.docker.internal:3001/mcp # LibreChat tourne souvent dans Docker
    headers:
      Authorization: 'Bearer ${MYEVENT_TOKEN}'
```

**Open WebUI** (version 0.6.31 ou plus) : réglages administrateur → outils externes → ajouter un
serveur de type **MCP (Streamable HTTP)**, authentification **Bearer**, coller le token dans le
champ clé.

**Cline** (VS Code) et **Goose** (terminal ou bureau) acceptent aussi un serveur Streamable HTTP.

**Client qui ne sait pas ajouter de header** : passer par `mcp-remote`, qui sert d'intermédiaire.

```json
{
  "command": "npx",
  "args": ["mcp-remote", "http://localhost:3001/mcp", "--header", "Authorization: Bearer <token>"]
}
```

### Une démo pédagogique

Brancher le même serveur sur 3 modèles différents via OpenRouter, et dérouler le même scénario
(voir [Tester](04-tester.md)). On voit que le serveur ne change pas d'une IA à l'autre, et que la
qualité de la conversation dépend du modèle. Les petits modèles locaux appellent souvent mal les
outils (arguments faux, boucles) : la validation Zod limite les dégâts.

## claude.ai et ChatGPT

Leurs « connecteurs » ne permettent pas de coller un token : ils exigent **OAuth** (un écran de
connexion MyEvent qui délivre un jeton à l'IA). C'est une étape bonus, à ajouter plus tard au
serveur.
