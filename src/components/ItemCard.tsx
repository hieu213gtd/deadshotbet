import { Eye, HeartPulse, Link2, Wind, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { memo } from 'react';
import { ITEM_METADATA } from '../data/gameConfig';
import { ItemInstance, ItemType } from '../types/game';

interface ItemCardProps {
  item: ItemInstance;
  disabled?: boolean;
  isBoss?: boolean;
  compactLandscape?: boolean;
  onUse?: (item: ItemInstance) => void;
}

function renderItemIcon(type: ItemType, className: string) {
  switch (type) {
    case 'MAGNIFIER':
      return <Eye className={className} />;
    case 'OVERCHARGE':
      return <Zap className={className} />;
    case 'HANDCUFFS':
      return <Link2 className={className} />;
    case 'ENERGY_DRINK':
      return <Wind className={className} />;
    case 'MEDKIT':
      return <HeartPulse className={className} />;
  }
}

export const ItemCard = memo(function ItemCard({
  item,
  disabled = false,
  isBoss = false,
  compactLandscape = false,
  onUse,
}: ItemCardProps) {
  const meta = ITEM_METADATA[item.type];

  if (isBoss) {
    return (
      <div
        title={`${meta.name}: ${meta.shortDesc}`}
        className={`flex flex-col items-center justify-center rounded-lg bg-gradient-to-b from-[#1C202C] to-[#0D1017] ring-1 ring-white/12 text-center select-none ${
          compactLandscape ? 'w-[60px] h-[48px] px-1 py-1' : 'w-20 h-16 px-2 py-1.5'
        }`}
      >
        {renderItemIcon(
          item.type,
          `${compactLandscape ? 'w-4 h-4' : 'w-4 h-4'} shrink-0 ${meta.accentClass}`
        )}
        <span
          className={`mt-0.5 font-bold text-slate-200 leading-tight truncate w-full ${
            compactLandscape ? 'text-[10px]' : 'text-[10px]'
          }`}
        >
          {meta.name}
        </span>
      </div>
    );
  }

  return (
    <motion.button
      type="button"
      whileHover={
        disabled
          ? undefined
          : {
              y: compactLandscape ? -4 : -8,
              scale: 1.04,
              transition: { type: 'spring', stiffness: 360, damping: 22 },
            }
      }
      whileTap={
        disabled
          ? undefined
          : {
              y: -1,
              scale: 0.95,
              transition: { type: 'spring', stiffness: 500, damping: 26 },
            }
      }
      disabled={disabled}
      onClick={() => onUse?.(item)}
      title={meta.shortDesc}
      className={`group relative flex flex-col items-center justify-between rounded-xl text-center transition-[border-color,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
        compactLandscape ? 'w-[88px] h-[84px] p-1.5' : 'w-24 h-24 p-2.5'
      } ${
        disabled
          ? 'bg-gradient-to-b from-[#141720]/75 to-[#0A0C12]/85 ring-1 ring-white/8 opacity-45 cursor-not-allowed'
          : 'bg-gradient-to-b from-[#23293B] via-[#171B28] to-[#0E1119] ring-1 ring-amber-300/45 hover:ring-amber-300 cursor-pointer'
      }`}
    >
      {!disabled && (
        <span className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/50 to-transparent" />
      )}

      <div className="w-full flex items-center justify-center pt-0.5">
        <div
          className={`rounded-full bg-black/50 flex items-center justify-center ring-1 ring-white/12 group-hover:ring-amber-300/45 transition-colors ${
            compactLandscape ? 'w-8 h-8' : 'w-8 h-8'
          }`}
        >
          {renderItemIcon(
            item.type,
            `w-4 h-4 ${meta.accentClass} group-hover:scale-110 transition-transform`
          )}
        </div>
      </div>

      <div className="w-full">
        <div
          className={`font-extrabold text-slate-100 leading-tight truncate ${
            compactLandscape ? 'text-xs' : 'text-[11px]'
          }`}
        >
          {meta.name}
        </div>
        <div
          className={`font-mono uppercase tracking-wider text-amber-300/90 mt-0.5 ${
            compactLandscape ? 'text-[9.5px]' : 'text-[9px]'
          }`}
        >
          {disabled ? 'Khóa' : 'Dùng'}
        </div>
      </div>
    </motion.button>
  );
});
