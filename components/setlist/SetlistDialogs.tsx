import React from 'react';
import { Modal } from '../ui/Modal';
import { inputCls, labelCls, secondaryBtn } from '../ui/styles';
import { dangerBtn, primarySm } from './shared';

interface ConfirmDialogProps {
  onClose: () => void;
  onConfirm: () => void;
}

export const DeleteSetlistDialog: React.FC<ConfirmDialogProps> = ({ onClose, onConfirm }) => (
  <Modal
    title="Supprimer la setlist ?"
    onClose={onClose}
    footer={<>
      <button type="button" onClick={onClose} className={secondaryBtn + ' h-11'}>Annuler</button>
      <button type="button" onClick={onConfirm} className={dangerBtn}>Supprimer</button>
    </>}
  >
    <p className="m-0 text-slate-600 dark:text-slate-400">Les chansons restent dans la bibliothèque. Cette action est définitive.</p>
  </Modal>
);

export const DuplicateSetlistDialog: React.FC<ConfirmDialogProps> = ({ onClose, onConfirm }) => (
  <Modal
    title="Dupliquer la setlist ?"
    onClose={onClose}
    footer={<>
      <button type="button" onClick={onClose} className={secondaryBtn + ' h-11'}>Annuler</button>
      <button type="button" onClick={onConfirm} className={primarySm}>Dupliquer</button>
    </>}
  >
    <p className="m-0 text-slate-600 dark:text-slate-400">Une copie sera créée avec tous ses morceaux, leurs tons et ses notes.</p>
  </Modal>
);

interface RenameSetlistDialogProps {
  title: string;
  onTitleChange: (title: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const RenameSetlistDialog: React.FC<RenameSetlistDialogProps> = ({ title, onTitleChange, onClose, onSubmit }) => (
  <Modal title="Renommer la setlist" onClose={onClose}>
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className={labelCls}>Nom</span>
        <input autoFocus type="text" value={title} onChange={(e) => onTitleChange(e.target.value)} className={inputCls} />
      </label>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} className={secondaryBtn + ' h-11'}>Annuler</button>
        <button type="submit" disabled={!title.trim()} className={primarySm}>Enregistrer</button>
      </div>
    </form>
  </Modal>
);
