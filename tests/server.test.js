// Test de bout en bout : un vrai client MCP parle au vrai serveur en HTTP,
// comme le ferait Claude Code ou l'assistant de l'app.
// Seuls le backend (src/api) et l'IGN (src/ign) sont remplacés par des faux.
jest.mock('../src/api');
jest.mock('../src/ign');

const { Client, StreamableHTTPClientTransport } = require('@modelcontextprotocol/client');
const { createApp } = require('../src/app');
const { callBackend } = require('../src/api');
const { searchAddresses } = require('../src/ign');

// Un brouillon valide, réutilisé dans plusieurs tests
const draft = {
  title: 'Anniv de Léa',
  type: 'anniv',
  date: '2030-06-15T19:00:00+02:00',
  format: 'inPerson',
  place: 'Chez moi',
  visibility: 'private',
};

let app;
let client;

// Démarre le serveur sur un port libre et connecte un client avec le token « TOKEN-TEST »
beforeAll(async () => {
  app = createApp().listen(0);
  await new Promise((resolve) => app.once('listening', resolve));
  const url = new URL(`http://127.0.0.1:${app.address().port}/mcp`);

  client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(
    new StreamableHTTPClientTransport(url, {
      requestInit: { headers: { Authorization: 'Bearer TOKEN-TEST' } },
    }),
  );
});

afterAll(async () => {
  await client.close();
  app.close();
});

beforeEach(() => jest.resetAllMocks());

// Le texte lu par l'IA dans la réponse d'un outil
const textOf = (result) => result.content[0].text;

describe('ce que le serveur expose', () => {
  it('liste les 5 outils, avec leurs annotations', async () => {
    const { tools } = await client.listTools();

    expect(tools.map((t) => t.name).sort()).toEqual([
      'create_event',
      'list_my_events',
      'preview_event',
      'search_address',
      'update_draft',
    ]);
    const createEvent = tools.find((t) => t.name === 'create_event');
    expect(createEvent.annotations.readOnlyHint).toBe(false);
    expect(createEvent.inputSchema.required).toEqual(
      expect.arrayContaining(['title', 'type', 'date', 'format', 'visibility']),
    );
  });

  it('donne le prompt creer-evenement, avec la date du jour et l’idée de l’utilisateur', async () => {
    const prompt = await client.getPrompt({
      name: 'creer-evenement',
      arguments: { idee: 'un apéro vendredi' },
    });
    const text = prompt.messages[0].content.text;

    expect(text).toContain('Nous sommes le');
    expect(text).toContain('« un apéro vendredi »');
    expect(text).toContain('preview_event');
  });

  it('donne les ressources types et regles', async () => {
    const types = await client.readResource({ uri: 'myevent://types' });
    const regles = await client.readResource({ uri: 'myevent://regles' });

    expect(JSON.parse(types.contents[0].text).types.map((t) => t.value)).toEqual([
      'anniv',
      'mariage',
      'apero',
      'concert',
    ]);
    expect(regles.contents[0].text).toContain('32 caractères maximum');
  });
});

describe('search_address', () => {
  it('renvoie les adresses de l’IGN et propose aussi un lieu libre, avec l’avertissement', async () => {
    searchAddresses.mockResolvedValue(['10 Rue de la Paix 75002 Paris']);

    const result = await client.callTool({
      name: 'search_address',
      arguments: { query: '10 rue de la paix' },
    });

    expect(searchAddresses).toHaveBeenCalledWith('10 rue de la paix');
    expect(textOf(result)).toContain('1. 10 Rue de la Paix 75002 Paris');
    expect(textOf(result)).toContain('« Chez moi », « À définir »');
    expect(textOf(result)).toContain("n'apparaîtra pas sur la carte");
    expect(result.structuredContent).toEqual({ addresses: ['10 Rue de la Paix 75002 Paris'] });
  });

  it('propose quand même un lieu libre quand aucune adresse n’est trouvée', async () => {
    searchAddresses.mockResolvedValue([]);

    const result = await client.callTool({
      name: 'search_address',
      arguments: { query: 'chez mamie' },
    });

    expect(textOf(result)).toContain('Aucune adresse trouvée');
    expect(textOf(result)).toContain('lieu libre');
  });

  it('prévient l’IA quand l’IGN est indisponible', async () => {
    searchAddresses.mockRejectedValue(new Error('IGN HTTP 503'));
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const result = await client.callTool({
      name: 'search_address',
      arguments: { query: '10 rue de la paix' },
    });

    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('indisponible');
  });
});

describe('preview_event', () => {
  it('renvoie le récapitulatif sans appeler le backend', async () => {
    const result = await client.callTool({ name: 'preview_event', arguments: draft });

    expect(result.isError).toBeFalsy();
    expect(textOf(result)).toContain('Type : Anniversaire');
    expect(textOf(result)).toContain('samedi 15 juin 2030 à 19:00');
    // showGuestList ajouté par défaut
    expect(result.structuredContent.draft).toEqual({ ...draft, showGuestList: true });
    expect(callBackend).not.toHaveBeenCalled();
  });

  it('montre la description dans le récapitulatif quand elle est donnée', async () => {
    const result = await client.callTool({
      name: 'preview_event',
      arguments: { ...draft, description: 'Venez déguisés !' },
    });

    expect(textOf(result)).toContain('Description : Venez déguisés !');
  });

  it('ramène « Apéro » (accent, majuscule) au type connu apero', async () => {
    const result = await client.callTool({
      name: 'preview_event',
      arguments: { ...draft, type: 'Apéro' },
    });

    expect(result.structuredContent.draft.type).toBe('apero');
    expect(textOf(result)).toContain('Type : Apéro');
  });

  it('avertit qu’un lieu libre ne sera pas sur la carte', async () => {
    const result = await client.callTool({ name: 'preview_event', arguments: draft });

    expect(textOf(result)).toContain('Sur place : Chez moi (lieu libre)');
    expect(textOf(result)).toContain("l'événement n'apparaîtra pas sur la carte");
    expect(result.structuredContent.onMap).toBe(false);
  });

  it('n’avertit pas avec une adresse exacte', async () => {
    const result = await client.callTool({
      name: 'preview_event',
      arguments: { ...draft, place: undefined, address: '10 Rue de la Paix 75002 Paris' },
    });

    expect(textOf(result)).toContain('Sur place : 10 Rue de la Paix 75002 Paris');
    expect(textOf(result)).not.toContain('carte');
    expect(result.structuredContent.onMap).toBe(true);
  });

  it('n’avertit pas pour un événement en ligne', async () => {
    const result = await client.callTool({
      name: 'preview_event',
      arguments: {
        ...draft,
        format: 'virtual',
        place: undefined,
        onlineUrl: 'https://meet.example.com/lea',
      },
    });

    expect(textOf(result)).toContain('En ligne : https://meet.example.com/lea');
    expect(textOf(result)).not.toContain('carte');
  });

  it('refuse un événement sur place sans adresse ni lieu', async () => {
    const result = await client.callTool({
      name: 'preview_event',
      arguments: { ...draft, place: undefined },
    });

    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('indiquer address');
  });

  it('refuse un événement en ligne sans lien', async () => {
    const result = await client.callTool({
      name: 'preview_event',
      arguments: { ...draft, format: 'virtual', place: undefined },
    });

    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('indiquer onlineUrl');
  });

  it('refuse une date passée et un nom trop long', async () => {
    const result = await client.callTool({
      name: 'preview_event',
      arguments: { ...draft, date: '2020-01-01T10:00:00Z', title: 'x'.repeat(33) },
    });

    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('La date est passée');
    expect(textOf(result)).toContain('title');
  });
});

describe('create_event', () => {
  it('appelle POST /events avec le token de l’appelant', async () => {
    callBackend.mockResolvedValue({ result: true, event: { _id: 'e42', title: 'Anniv de Léa' } });

    const result = await client.callTool({ name: 'create_event', arguments: draft });

    expect(callBackend).toHaveBeenCalledWith('/events', 'TOKEN-TEST', {
      method: 'POST',
      body: { ...draft, showGuestList: true },
    });
    expect(textOf(result)).toContain('Événement « Anniv de Léa » créé (id : e42).');
  });

  it('rappelle l’avertissement carte pour un lieu libre', async () => {
    callBackend.mockResolvedValue({ result: true, event: { _id: 'e42', title: 'Anniv de Léa' } });

    const result = await client.callTool({ name: 'create_event', arguments: draft });

    expect(textOf(result)).toContain("n'apparaîtra pas sur la carte");
    expect(result.structuredContent).toEqual({
      eventId: 'e42',
      title: 'Anniv de Léa',
      onMap: false,
    });
  });

  it('confirme la carte pour une adresse exacte (le backend renvoie une location)', async () => {
    callBackend.mockResolvedValue({
      result: true,
      event: { _id: 'e43', title: 'Anniv de Léa', location: { type: 'Point' } },
    });

    const result = await client.callTool({
      name: 'create_event',
      arguments: { ...draft, place: undefined, address: '10 Rue de la Paix 75002 Paris' },
    });

    expect(textOf(result)).toBe('Événement « Anniv de Léa » créé (id : e43).');
    expect(result.structuredContent.onMap).toBe(true);
  });

  it('renvoie l’erreur du backend à l’IA', async () => {
    callBackend.mockResolvedValue({
      result: false,
      error: 'Adresse introuvable. Vérifie la rue et le code postal.',
    });

    const result = await client.callTool({ name: 'create_event', arguments: draft });

    expect(result.isError).toBe(true);
    expect(textOf(result)).toBe(
      'Création refusée : Adresse introuvable. Vérifie la rue et le code postal.',
    );
  });

  it('ne va pas jusqu’au backend si le brouillon est invalide', async () => {
    const result = await client.callTool({
      name: 'create_event',
      arguments: { ...draft, visibility: 'secret' },
    });

    expect(result.isError).toBe(true);
    expect(callBackend).not.toHaveBeenCalled();
  });
});

describe('list_my_events', () => {
  it('liste les événements renvoyés par GET /events/me', async () => {
    callBackend.mockResolvedValue({
      result: true,
      events: [
        {
          _id: 'e1',
          title: 'Apéro',
          date: '2030-06-15T17:00:00.000Z',
          myRole: 'organiser',
          myStatus: 'accepted',
          location: { address: 'ne doit pas apparaître' },
        },
      ],
    });

    const result = await client.callTool({ name: 'list_my_events', arguments: {} });

    expect(callBackend).toHaveBeenCalledWith('/events/me', 'TOKEN-TEST');
    expect(textOf(result)).toContain(
      '- Apéro · samedi 15 juin 2030 à 19:00 · organiser (accepted)',
    );
    expect(result.structuredContent.events).toEqual([
      {
        id: 'e1',
        title: 'Apéro',
        date: '2030-06-15T17:00:00.000Z',
        role: 'organiser',
        status: 'accepted',
      },
    ]);
  });

  it('dit quand il n’y a aucun événement', async () => {
    callBackend.mockResolvedValue({ result: true, events: [] });

    const result = await client.callTool({ name: 'list_my_events', arguments: {} });

    expect(textOf(result)).toBe("L'utilisateur n'a encore aucun événement.");
  });

  it('renvoie l’erreur du backend (token invalide)', async () => {
    callBackend.mockResolvedValue({
      result: false,
      error: 'Tu dois être connecté pour consulter tes événements.',
    });

    const result = await client.callTool({ name: 'list_my_events', arguments: {} });

    expect(result.isError).toBe(true);
    expect(textOf(result)).toBe('Tu dois être connecté pour consulter tes événements.');
  });
});

describe('update_draft', () => {
  const update = (args) => client.callTool({ name: 'update_draft', arguments: args });

  it('garde les champs valides et liste ceux qui manquent', async () => {
    const result = await update({ title: 'Apéro de Noël', type: 'Apéro' });

    expect(result.isError).toBeFalsy();
    // « Apéro » ramené au type connu
    expect(result.structuredContent.draft).toEqual({ title: 'Apéro de Noël', type: 'apero' });
    expect(result.structuredContent.missing).toEqual(['date', 'format', 'visibility']);
    expect(textOf(result)).toContain(
      'Il manque : date et heure, sur place ou en ligne, public ou privé',
    );
    expect(callBackend).not.toHaveBeenCalled();
  });

  it('garde la description (facultative : elle ne manque jamais)', async () => {
    const description = 'Raclette entre amis, chacun apporte son fromage.';
    const result = await update({ title: 'Raclette', description });

    expect(result.structuredContent.draft).toEqual({ title: 'Raclette', description });
    expect(result.structuredContent.missing).not.toContain('description');
  });

  it('refuse une description de plus de 1000 caractères, sans perdre le reste', async () => {
    const result = await update({ title: 'Raclette', description: 'a'.repeat(1001) });

    expect(result.structuredContent.draft).toEqual({ title: 'Raclette' });
  });

  it('un champ faux n’empêche pas d’enregistrer les autres', async () => {
    const result = await update({
      title: 'Un nom beaucoup trop long pour un événement MyEvent',
      date: '2001-01-01T19:00:00+01:00',
      visibility: 'private',
    });

    expect(result.structuredContent.draft).toEqual({ visibility: 'private' });
    expect(Object.keys(result.structuredContent.errors)).toEqual(['title', 'date']);
    expect(textOf(result)).toContain('À corriger : date et heure (date passée');
  });

  it('sur place sans lieu : le lieu manque ; avec un lieu libre : avertissement carte', async () => {
    const withoutPlace = await update({ format: 'inPerson' });
    expect(withoutPlace.structuredContent.missing).toContain('address');

    const result = await update({ ...draft });
    expect(result.structuredContent.missing).toEqual([]);
    expect(textOf(result)).toContain('Tous les champs obligatoires sont remplis');
    expect(textOf(result)).toContain("n'apparaîtra pas sur la carte");
  });

  it('en ligne : le lien manque tant qu’il n’est pas donné', async () => {
    const result = await update({ format: 'virtual' });

    expect(result.structuredContent.missing).toContain('onlineUrl');
  });
});
