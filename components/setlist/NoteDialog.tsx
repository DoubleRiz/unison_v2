import React from 'react';
import { TextItem } from '../../types';
import { TEXT_COLORS, TEXT_SIZES } from '../../constants/textNoteStyles';
import { Modal } from '../ui/Modal';
import { inputCls, labelCls, secondaryBtn } from '../ui/styles';
import { primarySm } from './shared';

/** Note en cours de saisie ; `id` vaut 'new' tant qu'elle n'est pas créée. */
export type NoteDraft = Pick<TextItem, 'id' | 'content' | 'color' | 'size'>;

export const NEW_NOTE: NoteDraft = { id: 'new', content: '', color: 'amber', size: 'md' };

interface NoteDialogProps {
  draft: NoteDraft;
  onChange: (draft: NoteDraft) => void;
  onClose: () => void;
  onSave: () => void;
}

export const NoteDialog: React.FC<NoteDialogProps> = ({ draft, onChange, onClose, onSave }) => (
  <Modal
    title={draft.id === 'new' ? 'Ajouter une note' : 'Modifier la note'}
    onClose={onClose}
    width="md"
    footer={<>
      <button type="button" onClick={onClose} className={secondaryBtn + ' h-11'}>Annuler</button>
      <button type="button" onClick={onSave} disabled={!draft.content.trim()} className={primarySm}>Enregistrer</button>
    </>}
  >
    <label className="flex flex-col gap-1.5">
      <span className={labelCls}>Texte</span>
      <textarea
        autoFocus
        value={draft.content}
        onChange={(e) => onChange({ ...draft, content: e.target.value })}
        placeholder="Pause, Théo passe à la mandoline"
        className={inputCls + ' h-24 py-2 resize-none'}
      />
    </label>
    <div className="flex gap-4">
      <label className="flex-1 flex flex-col gap-1.5">
        <span className={labelCls}>Taille (PDF)</span>
        <select value={draft.size} onChange={(e) => onChange({ ...draft, size: e.target.value as NoteDraft['size'] })} className={inputCls}>
          {Object.entries(TEXT_SIZES).map(([key, size]) => (
            <option key={key} value={key}>{size.description}</option>
          ))}
        </select>
      </label>
      <label className="flex-1 flex flex-col gap-1.5">
        <span className={labelCls}>Couleur (PDF)</span>
        <select value={draft.color} onChange={(e) => onChange({ ...draft, color: e.target.value })} className={inputCls}>
          {Object.entries(TEXT_COLORS).map(([key, color]) => (
            <option key={key} value={key}>{color.label}</option>
          ))}
        </select>
      </label>
    </div>
  </Modal>
);
