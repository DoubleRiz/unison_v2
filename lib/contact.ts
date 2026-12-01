/** Envoi du formulaire de contact au scénario n8n « Unison · Formulaire de contact ». */
const WEBHOOK_URL =
  import.meta.env.VITE_CONTACT_WEBHOOK_URL || 'https://n8n-ov4g.srv2137549.hstgr.cloud/webhook/unison-contact';

const TIMEOUT_MS = 20000;
const GENERIC_ERROR = "L'envoi a échoué. Votre message est conservé : réessayez dans un instant.";

export type ContactType = 'contact' | 'bug' | 'evolution';

export const CONTACT_TYPES: { value: ContactType; label: string }[] = [
  { value: 'contact', label: 'Prendre contact' },
  { value: 'bug', label: 'Signaler un bug' },
  { value: 'evolution', label: 'Proposer une évolution' }
];

export const MESSAGE_MIN = 10;
export const MESSAGE_MAX = 5000;

export interface ContactRequest {
  type: ContactType;
  email: string;
  message: string;
  connecte: boolean;
  /** Temps passé sur le formulaire, en ms : un envoi immédiat trahit un robot. */
  duree: number;
  /** Champ piège, invisible pour les humains : doit rester vide. */
  site_web: string;
}

/** Rejette avec un message affichable si la demande n'est pas partie. */
export async function sendContact(request: ContactRequest): Promise<void> {
  let res: Response;
  let body: { ok?: boolean; erreur?: string } | null;
  try {
    res = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    body = await res.json().catch(() => null);
  } catch {
    throw new Error(GENERIC_ERROR);
  }
  if (!res.ok || body?.ok !== true) throw new Error(body?.erreur || GENERIC_ERROR);
}
