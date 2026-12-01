import React from 'react';
import { FileDown } from 'lucide-react';
import { Setlist, SetlistItem } from '../../types';
import { buildInitialDocument } from '../../utils/setlistDocument';
import { exportLayoutDocumentToPdf } from '../../utils/setlistDocumentPdf';
import { exportSetlistListToPdf } from '../../utils/setlistListPdf';
import { Modal } from '../ui/Modal';
import { inputCls, labelCls, secondaryBtn } from '../ui/styles';
import { primarySm } from './shared';

interface SetlistPdfExportProps {
  setlist: Setlist;
  items: SetlistItem[];
  title: string;
  onTitleChange: (title: string) => void;
  /** Charge le texte des morceaux venus de la liste allégée. */
  withSongDetails: (items: SetlistItem[]) => Promise<SetlistItem[]>;
  onClose: () => void;
}

export const SetlistPdfExport: React.FC<SetlistPdfExportProps> = ({ setlist, items, title, onTitleChange, withSongDetails, onClose }) => {
  const exportToPDF = async () => {
    if (items.length === 0) return;
    onClose();

    const detailed = await withSongDetails(items);
    const doc = setlist.mode === 'document'
      ? exportLayoutDocumentToPdf(setlist.layout_document ?? buildInitialDocument(detailed), detailed, title)
      : exportSetlistListToPdf(detailed, title);
    doc.save(`${title}.pdf`);
  };

  return (
    <Modal
      title="Exporter en PDF"
      onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose} className={secondaryBtn + ' h-11'}>Annuler</button>
        <button type="button" onClick={exportToPDF} className={primarySm}><FileDown size={16} /> Exporter</button>
      </>}
    >
      <label className="flex flex-col gap-1.5">
        <span className={labelCls}>Titre du document</span>
        <input type="text" value={title} onChange={(e) => onTitleChange(e.target.value)} className={inputCls} />
      </label>
      <p className="m-0 text-sm text-slate-600 dark:text-slate-400">
        Les chansons et les notes s'enchaînent en continu. Une chanson qui ne tient pas sur la page commence sur la suivante.
      </p>
    </Modal>
  );
};
