import React, { useRef } from 'react';
import { ChevronDown, ChevronUp, Edit2, GripVertical, Minus, Plus, X } from 'lucide-react';
import { SetlistItem, TextItem } from '../../types';
import { TEXT_COLORS } from '../../constants/textNoteStyles';
import { transpose as transposeChord } from '../../utils/musicLogic';
import { KeyBadge } from '../ui/Brand';
import { iconBtn } from './shared';

interface SetlistOrderListProps {
  items: SetlistItem[];
  loaded: boolean;
  /** Favoris : ordre non modifiable. */
  isVirtual: boolean;
  onMove: (fromIndex: number, toIndex: number) => void;
  onRemove: (itemId: string) => void;
  onTransposeChange: (itemId: string, transpose: number) => void;
  onEditNote: (item: TextItem) => void;
}

/** Ordre de passage : morceaux et notes, réordonnables. */
export const SetlistOrderList: React.FC<SetlistOrderListProps> = ({
  items, loaded, isVirtual, onMove, onRemove, onTransposeChange, onEditNote,
}) => {
  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);

  const handleDragStart = (e: React.DragEvent<HTMLLIElement>, position: number) => {
    if (isVirtual) return;
    dragItem.current = position;
    e.currentTarget.classList.add('opacity-50');
  };

  const handleDragEnter = (_e: React.DragEvent<HTMLLIElement>, position: number) => {
    if (isVirtual) return;
    dragOverItem.current = position;
  };

  const handleDragEnd = (e: React.DragEvent<HTMLLIElement>) => {
    if (isVirtual) return;
    e.currentTarget.classList.remove('opacity-50');
    const from = dragItem.current;
    const to = dragOverItem.current;
    if (from === null || to === null || from === to) return;

    dragItem.current = null;
    dragOverItem.current = null;
    onMove(from, to);
  };

  let songNumber = 0;

  return (
    <ol className="list-none m-0 p-0 flex flex-col">
      {!loaded && (
        <li className="py-10 text-slate-500 text-sm">Chargement…</li>
      )}

      {loaded && items.length === 0 && (
        isVirtual ? (
          <li className="py-8 text-slate-600 dark:text-slate-400">Aucune chanson en favori pour l'instant. Ajoutez-en depuis la fiche d'une chanson.</li>
        ) : (
          <>
            <li className="flex items-center gap-3.5 min-h-[52px] border-b border-dashed border-slate-400 text-slate-500">
              <span className="w-7 text-right font-mono font-bold">1</span>
              <span className="hidden lg:inline">Ajoutez une chanson depuis la bibliothèque, à droite</span>
              <span className="lg:hidden">Ajoutez une chanson depuis la bibliothèque</span>
            </li>
            <li className="flex items-center gap-3.5 min-h-[52px] border-b border-dashed border-slate-400 text-slate-400">
              <span className="w-7 text-right font-mono font-bold">2</span>
            </li>
          </>
        )
      )}

      {loaded && items.map((item, index) => {
        const reorder = !isVirtual && (
          <span className="flex items-center gap-0.5 shrink-0">
            <button type="button" onClick={() => onMove(index, index - 1)} disabled={index === 0} aria-label="Monter" className={iconBtn}><ChevronUp size={18} /></button>
            <button type="button" onClick={() => onMove(index, index + 1)} disabled={index === items.length - 1} aria-label="Descendre" className={iconBtn}><ChevronDown size={18} /></button>
            <button type="button" onClick={() => onRemove(item.id)} aria-label="Retirer de la setlist" className={iconBtn + ' hover:text-red-600 dark:hover:text-red-400'}><X size={18} /></button>
          </span>
        );

        if (item.type === 'text') {
          return (
            <li
              key={item.id}
              draggable={!isVirtual}
              onDragStart={(e) => handleDragStart(e, index)}
              onDragEnter={(e) => handleDragEnter(e, index)}
              onDragEnd={handleDragEnd}
              onDragOver={(e) => e.preventDefault()}
              className="border-b border-slate-200 dark:border-slate-800"
            >
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-3.5 gap-y-1 min-h-[44px] py-1.5 pl-3 sm:pl-16 pr-1 bg-slate-100 dark:bg-slate-950">
                <span className="text-xs font-semibold uppercase text-amber-700 dark:text-amber-400 shrink-0" style={{ letterSpacing: '0.08em' }}>Note</span>
                <span aria-hidden="true" className="w-2 h-2 rounded-sm shrink-0" style={{ background: TEXT_COLORS[item.color]?.hex }} />
                <span className="flex-1 min-w-0 max-sm:order-last max-sm:basis-full max-sm:pb-1 italic text-slate-600 dark:text-slate-400 break-words">{item.content}</span>
                {!isVirtual && (
                  <button type="button" onClick={() => onEditNote(item)} aria-label="Modifier la note" className={iconBtn + ' max-sm:ml-auto'}><Edit2 size={15} /></button>
                )}
                {reorder}
              </div>
            </li>
          );
        }

        songNumber += 1;
        const shownKey = item.song.key ? transposeChord(item.song.key, item.transpose) : '';
        return (
          <li
            key={item.id}
            draggable={!isVirtual}
            onDragStart={(e) => handleDragStart(e, index)}
            onDragEnter={(e) => handleDragEnter(e, index)}
            onDragEnd={handleDragEnd}
            onDragOver={(e) => e.preventDefault()}
            className="border-b border-slate-200 dark:border-slate-800"
          >
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-3.5 gap-y-1 min-h-[56px] py-1.5 px-1">
              {!isVirtual && <GripVertical size={16} className="hidden sm:block text-slate-400 cursor-grab shrink-0" aria-hidden="true" />}
              <span className="w-7 text-right font-mono font-bold text-slate-500 shrink-0">{songNumber}</span>
              <span className="flex-1 min-w-0 max-sm:basis-[calc(100%-3rem)] flex flex-col leading-tight">
                <span className="font-semibold break-words">{item.song.title}</span>
                <span className="text-sm text-slate-500 dark:text-slate-400 truncate">{item.song.artist}</span>
              </span>
              <span className="flex items-center gap-0.5 shrink-0 max-sm:ml-[2.6rem] max-sm:mr-auto" role="group" aria-label={`Ton de ${item.song.title}`}>
                <button type="button" onClick={() => onTransposeChange(item.id, item.transpose - 1)} aria-label="Baisser d'un demi-ton" className={iconBtn + ' w-7 h-7'}><Minus size={14} /></button>
                <span title={item.transpose !== 0 ? `${item.transpose > 0 ? '+' : ''}${item.transpose} demi-ton(s), original en ${item.song.key}` : 'Ton original'}>
                  {shownKey ? <KeyBadge outlined={item.transpose !== 0}>{shownKey}</KeyBadge> : <span className="font-mono text-sm text-slate-500">{item.transpose > 0 ? '+' : ''}{item.transpose}</span>}
                </span>
                <button type="button" onClick={() => onTransposeChange(item.id, item.transpose + 1)} aria-label="Monter d'un demi-ton" className={iconBtn + ' w-7 h-7'}><Plus size={14} /></button>
              </span>
              {reorder}
            </div>
          </li>
        );
      })}
    </ol>
  );
};
