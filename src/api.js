// Seule porte vers l'API MyEvent : chaque outil MCP passe par ici,
// avec le token de l'utilisateur qui parle à l'IA.
async function callBackend(path, token, { method = 'GET', body } = {}) {
  try {
    const response = await fetch(`${process.env.BACKEND_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: body && JSON.stringify(body),
    });
    // Le backend répond toujours { result: true, ... } ou { result: false, error }
    return await response.json();
  } catch (error) {
    return { result: false, error: `Backend injoignable : ${error.message}` };
  }
}

module.exports = { callBackend };
