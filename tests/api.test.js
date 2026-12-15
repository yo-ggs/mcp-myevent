const { callBackend } = require('../src/api');

// callBackend utilise fetch : on le remplace par un faux pour ne pas appeler le vrai backend
beforeEach(() => {
  process.env.BACKEND_URL = 'http://backend.test';
  global.fetch = jest.fn();
});

describe('callBackend', () => {
  it('envoie le token et le corps JSON au backend, et renvoie sa réponse', async () => {
    fetch.mockResolvedValue({ json: async () => ({ result: true, event: { _id: 'e1' } }) });

    const data = await callBackend('/events', 'TOKEN', {
      method: 'POST',
      body: { title: 'Apéro' },
    });

    expect(fetch).toHaveBeenCalledWith('http://backend.test/events', {
      method: 'POST',
      headers: { Authorization: 'Bearer TOKEN', 'Content-Type': 'application/json' },
      body: '{"title":"Apéro"}',
    });
    expect(data).toEqual({ result: true, event: { _id: 'e1' } });
  });

  it('fait un GET sans corps par défaut', async () => {
    fetch.mockResolvedValue({ json: async () => ({ result: true, events: [] }) });

    await callBackend('/events/me', 'TOKEN');

    expect(fetch.mock.calls[0][1].method).toBe('GET');
    expect(fetch.mock.calls[0][1].body).toBeUndefined();
  });

  it('renvoie une erreur lisible quand le backend ne répond pas', async () => {
    fetch.mockRejectedValue(new Error('fetch failed'));

    const data = await callBackend('/events/me', 'TOKEN');

    expect(data).toEqual({ result: false, error: 'Backend injoignable : fetch failed' });
  });
});
