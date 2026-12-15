import React, { useState } from 'react';
import { Group } from '../../types';
import { DEFAULT_SETLIST_ICON } from '../../constants/setlistIcons';
import { NewSetlist } from '../../hooks/useSetlists';
import { SetlistIconPicker } from '../SetlistIconPicker';
import { Modal } from '../ui/Modal';
import { Segmented } from '../ui/Segmented';
import { inputCls, labelCls, secondaryBtn } from '../ui/styles';
import { primarySm } from './shared';

interface CreateSetlistDialogProps {
  groups: Group[];
  /** En cas d'échec le dialogue reste ouvert : le titre saisi n'est pas perdu. */
  onCreate: (values: NewSetlist) => void;
  onClose: () => void;
}

export const CreateSetlistDialog: React.FC<CreateSetlistDialogProps> = ({ groups, onCreate, onClose }) => {
  const [title, setTitle] = useState('');
  const [groupId, setGroupId] = useState('');
  const [mode, setMode] = useState<'list' | 'document'>('list');
  const [icon, setIcon] = useState<string>(DEFAULT_SETLIST_ICON);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate({ title: title.trim(), groupId, mode, icon });
  };

  return (
    <Modal title="Nouvelle setlist" onClose={onClose} width="md">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className={labelCls}>Nom</span>
          <input autoFocus type="text" placeholder="Répétition jeudi" value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} />
        </label>
        <div className="flex flex-col gap-1.5">
          <span className={labelCls} id="lbl-mode">Présentation</span>
          <Segmented
            label="Présentation"
            value={mode}
            onChange={setMode}
            options={[{ value: 'list', label: 'Liste' }, { value: 'document', label: 'Document' }]}
            className="self-start"
          />
          <span className="text-sm text-slate-500 dark:text-slate-400">
            {mode === 'list' ? 'Les morceaux et les notes s\'enchaînent dans l\'ordre.' : 'Mise en page libre, avec texte riche entre les morceaux.'}
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className={labelCls} id="lbl-icon">Icône</span>
          <SetlistIconPicker value={icon} onChange={setIcon} labelledBy="lbl-icon" />
        </div>
        {groups.length > 0 && (
          <label className="flex flex-col gap-1.5">
            <span className={labelCls}>Partager avec</span>
            <select value={groupId} onChange={(e) => setGroupId(e.target.value)} className={inputCls}>
              <option value="">Personne (setlist personnelle)</option>
              {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </label>
        )}
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={secondaryBtn + ' h-11'}>Annuler</button>
          <button type="submit" disabled={!title.trim()} className={primarySm}>Créer</button>
        </div>
      </form>
    </Modal>
  );
};
