// Point d'entrée : charge le .env puis démarre le serveur HTTP (yarn start)
require('dotenv').config({ quiet: true });
const { createApp } = require('./app');

// || et pas ?? : « PORT= » vide dans le .env donnerait un port au hasard
const port = process.env.PORT || 3001;

createApp().listen(port, () => {
  console.log(`Serveur MCP MyEvent prêt sur http://localhost:${port}/mcp`);
  console.log(`Backend appelé : ${process.env.BACKEND_URL}`);
});
