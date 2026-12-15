import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { deleteMyAccount, downloadMyData } from '../lib/account';
import { Modal } from './ui/Modal';
import { errorMessage } from './ui/Toast';
import { alertCls, inputCls, labelCls, secondaryBtn } from './ui/styles';

interface AccountDataProps {
  email: string;
  onNavigateToPrivacy: () => void;
  onDeleted: () => void;
}

/** Droits RGPD de la personne connectée : export et suppression du compte. */
const AccountData: React.FC<AccountDataProps> = ({ email, onNavigateToPrivacy, onDeleted }) => {
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleExport = async () => {
    setExporting(true);
    setExportError(null);
    try {
      await downloadMyData();
    } catch (error) {
      setExportError(errorMessage("L'export a échoué.", error));
    } finally {
      setExporting(false);
    }
  };

  const closeModal = () => {
    if (deleting) return;
    setConfirming(false);
    setPassword('');
    setDeleteError(null);
  };

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteMyAccount(email, password);
      onDeleted();
    } catch (error) {
      setDeleteError(errorMessage("Le compte n'a pas été supprimé.", error));
      setDeleting(false);
    }
  };

  return (
    <section aria-labelledby="account-data-title" className="flex flex-col gap-4 pt-8 border-t border-slate-200 dark:border-slate-800">
      <h2 id="account-data-title" className="m-0 font-display font-bold text-[21px]">Mes données</h2>
      <div className="flex flex-wrap gap-10 items-start">
        <div className="flex-[1_1_360px] min-w-0 flex flex-col gap-2.5">
          <span className={labelCls}>Exporter mes données</span>
          <p className="m-0 text-sm text-slate-600 dark:text-slate-400">
            Compte, chansons, setlists, favoris, commentaires et groupes, dans un fichier JSON.{' '}
            <button type="button" onClick={onNavigateToPrivacy} className="underline underline-offset-[3px] decoration-1">Politique de confidentialité</button>
          </p>
          {exportError && <p role="alert" className={alertCls('error')}>{exportError}</p>}
          <button type="button" onClick={handleExport} disabled={exporting} className={secondaryBtn + ' self-start'}>
            {exporting ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}
            Télécharger mes données
          </button>
        </div>
        <div className="flex-[1_1_300px] min-w-0 flex flex-col gap-2.5">
          <span className={labelCls}>Supprimer mon compte</span>
          <p className="m-0 text-sm text-slate-600 dark:text-slate-400">La suppression est immédiate et définitive.</p>
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="self-start inline-flex items-center justify-center h-10 px-4 rounded-md border border-red-500 dark:border-red-400 text-red-700 dark:text-red-400 font-semibold hover:bg-red-50 dark:hover:bg-red-900/40 transition-colors"
          >
            Supprimer mon compte…
          </button>
        </div>
      </div>

      {confirming && (
        <Modal title="Supprimer mon compte ?" onClose={closeModal} width="md">
          <form onSubmit={handleDelete} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2.5 text-sm text-slate-600 dark:text-slate-400">
              <p className="m-0"><strong className="text-ink dark:text-slate-100">Supprimés :</strong> votre compte, vos chansons privées, vos setlists personnelles, vos favoris et vos commentaires.</p>
              <p className="m-0"><strong className="text-ink dark:text-slate-100">Conservées sans votre nom :</strong> vos chansons publiques ou partagées avec un groupe, notes comprises. Pour les effacer aussi, supprimez-les ou rendez-les privées avant.</p>
              <p className="m-0"><strong className="text-ink dark:text-slate-100">Transmis :</strong> vos groupes passent à un autre membre (supprimés s'il n'y en a pas), et vos setlists de groupe au responsable du groupe.</p>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className={labelCls}>Mot de passe, pour confirmer</span>
              <input type="password" required autoFocus autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
            </label>
            {deleteError && <p role="alert" className={alertCls('error')}>{deleteError}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={closeModal} disabled={deleting} className={secondaryBtn}>Annuler</button>
              <button type="submit" disabled={deleting || !password} className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-md bg-red-600 hover:bg-red-700 text-white font-semibold transition-colors disabled:opacity-50">
                {deleting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                Supprimer définitivement
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
};

export default AccountData;
