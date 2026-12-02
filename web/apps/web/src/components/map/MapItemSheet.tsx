import type { AppLang } from '@edu-ai/core/lang';
import type { ItemDifficulty } from '@edu-ai/core/api/knowledgeItem';
import { DIFFICULTY_WORDS } from '@edu-ai/core/lib/itemDifficulty';
import { SAILOR_MAP_WORDS } from '@edu-ai/core/lib/sailorMap3d/demoRoute';
import type { GemFill } from '@edu-ai/core/lib/sailorMap3d/model';
import { Button } from '../h/Button';
import { GemIcon } from '../h/GemIcon';
import { GEM_LEVEL_INK } from '../h/gemLevelInk';
import { Sheet } from '../h/Sheet';

// (`where`: its topic and its island or section, the line under its name)
export type MapItem = { name: string; topic: string; where: string; fill: GemFill; difficulty: ItemDifficulty };

// An item tapped on a subject's map, in both looks (Sailor's 3D islands, the standard look's mind map): its gem, name,
// where it is, its state and difficulty, a short note, Practise and Open in the book (dummy details for now: the
// map's data is a demo, docs/sailor-3d-island.md).
export function MapItemSheet({ item, open, onClose, lang }: { item: MapItem | null; open: boolean; onClose: () => void; lang: AppLang }) {
  const w = SAILOR_MAP_WORDS[lang];
  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) onClose(); }} title={item?.name} lang={lang}>
      {item && (
        <div className="flex flex-col gap-4 px-6 pb-6 pt-2">
          <div className="flex items-center gap-3">
            <GemIcon size={40} fill={item.fill === 'none' ? 'empty' : item.fill} level={item.difficulty} />
            <div className="flex min-w-0 flex-col">
              <h2 className="truncate text-[20px] font-semibold text-text">{item.name}</h2>
              <span className="text-[13px] text-text-muted">{item.where}</span>
            </div>
          </div>
          <span className="flex flex-wrap gap-2">
            <span className="rounded-full bg-surface-2 px-3 py-1 text-[13px] font-medium text-text">{w.state[item.fill]}</span>
            {/* its difficulty, in its gem's colour */}
            <span className={`rounded-full px-3 py-1 text-[13px] font-medium ${GEM_LEVEL_INK[item.difficulty]}`}>{DIFFICULTY_WORDS[lang][item.difficulty]}</span>
          </span>
          <p className="text-[15px] leading-6 text-text">{w.about(item.name, item.topic)}</p>
          <div className="flex flex-wrap gap-2">
            <Button disabled>{w.practise} · {w.soon}</Button>
            <Button variant="secondary" disabled>{w.read} · {w.soon}</Button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
