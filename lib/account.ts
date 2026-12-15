import { supabase } from './supabaseClient';
import { UserFacingError } from '../components/ui/Toast';

/** Télécharge toutes les données de la personne connectée (droit d'accès, portabilité). */
export async function downloadMyData(): Promise<void> {
  const { data, error } = await supabase.rpc('export_my_data');
  if (error) throw error;
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `unison-mes-donnees-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Supprime définitivement le compte, après vérification du mot de passe. */
export async function deleteMyAccount(email: string, password: string): Promise<void> {
  const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
  if (authError) {
    if (authError.message === 'Invalid login credentials') throw new UserFacingError('Mot de passe incorrect.');
    throw authError;
  }
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;

  // Le compte n'existe plus : on efface aussi la session de cet appareil, même si l'API de déconnexion échoue.
  await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
  try {
    Object.keys(localStorage).filter(k => k.startsWith('sb-')).forEach(k => localStorage.removeItem(k));
  } catch { /* stockage indisponible : rien à effacer */ }
}
