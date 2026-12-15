# 6. Déployer sur Render

Le serveur MCP est un **deuxième service Render**, à côté du backend.

## Créer le service

1. Render → **New** → **Web Service** → choisir le dépôt `yo-ggs/mcp-myevent`.
2. Réglages :

| Réglage       | Valeur         |
| ------------- | -------------- |
| Branch        | `main`         |
| Runtime       | Node           |
| Build Command | `yarn install` |
| Start Command | `yarn start`   |
| Instance Type | Free           |

3. **Environment** → ajouter `BACKEND_URL` = l'URL Render du backend, sans `/` à la fin.
   Ne pas définir `PORT` : Render le fournit lui-même.
4. **Create Web Service**. Une fois en ligne, ouvrir l'URL du service : la page doit afficher
   « Serveur MCP MyEvent : connecter un client MCP sur /mcp ».

L'URL à donner aux IA est alors `https://<nom-du-service>.onrender.com/mcp`.

Chaque fusion sur `main` redéploie automatiquement le service.

## À savoir

- **Mise en veille** : en offre gratuite, un service dort après 15 minutes sans requête et met
  environ une minute à se réveiller. Le serveur MCP et le backend dorment chacun de leur côté :
  le premier appel peut répondre « Backend injoignable ». Réessayer une minute plus tard.
- **Version de Node** : `package.json` demande Node 20 minimum (`engines`), le minimum du SDK MCP.
- **Sécurité** : le serveur MCP n'a aucun secret. Il transmet le token de l'appelant au backend,
  qui fait toutes les vérifications. Ne jamais mettre de token dans les variables d'environnement
  du service.
