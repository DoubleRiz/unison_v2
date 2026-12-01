import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendContact, type ContactRequest } from './contact';

const request: ContactRequest = {
  type: 'bug', email: 'test@example.com', message: 'Un message de test.', connecte: false, duree: 5000, site_web: ''
};
const respond = (status: number, body: string) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(body, { status })));

afterEach(() => vi.unstubAllGlobals());

describe('sendContact', () => {
  it('réussit quand le scénario confirme', async () => {
    respond(200, '{"ok":true}');
    await expect(sendContact(request)).resolves.toBeUndefined();
  });

  it("affiche l'erreur renvoyée par le scénario", async () => {
    respond(429, '{"ok":false,"erreur":"Trop de demandes envoyées."}');
    await expect(sendContact(request)).rejects.toThrow('Trop de demandes envoyées.');
  });

  it.each([
    [500, '{"message":"Error in workflow"}'],
    [404, 'introuvable'],
    [200, '']
  ])('échoue sans confirmation (%i)', async (status, body) => {
    respond(status, body);
    await expect(sendContact(request)).rejects.toThrow("L'envoi a échoué");
  });

  it('échoue hors ligne', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    await expect(sendContact(request)).rejects.toThrow("L'envoi a échoué");
  });
});
