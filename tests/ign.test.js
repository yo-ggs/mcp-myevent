const { searchAddresses } = require('../src/ign');

// On remplace fetch pour ne pas appeler le vrai service de l'IGN
beforeEach(() => {
  global.fetch = jest.fn();
});

describe('searchAddresses', () => {
  it('demande 3 adresses à l’IGN et renvoie leurs libellés', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        features: [
          { properties: { label: '10 Rue de la Paix 75002 Paris' } },
          { properties: { label: '10 Rue de la Paix 95240 Cormeilles-en-Parisis' } },
        ],
      }),
    });

    const addresses = await searchAddresses('10 rue de la paix');

    const url = fetch.mock.calls[0][0];
    expect(url.searchParams.get('q')).toBe('10 rue de la paix');
    expect(url.searchParams.get('limit')).toBe('3');
    expect(addresses).toEqual([
      '10 Rue de la Paix 75002 Paris',
      '10 Rue de la Paix 95240 Cormeilles-en-Parisis',
    ]);
  });

  it('lève une erreur quand l’IGN répond en erreur', async () => {
    fetch.mockResolvedValue({ ok: false, status: 503 });

    await expect(searchAddresses('paris')).rejects.toThrow('IGN HTTP 503');
  });
});
