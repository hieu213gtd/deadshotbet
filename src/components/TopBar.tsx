import { ScreenMode } from '../types/game';

interface TopBarProps {
  screen: ScreenMode;
  onNavigate: (mode: ScreenMode) => void;
  onQuickStart: () => void;
  onOpenRules: () => void;
}

export function TopBar({ screen, onNavigate, onQuickStart, onOpenRules }: TopBarProps) {
  return (
    <header className="relative z-30 h-[52px] shrink-0 flex items-center justify-between gap-8 px-7 bg-[#0A0B0F]/95 border-b border-white/10 backdrop-blur-md">
      {/* Zone 1: Single text element wordmark */}
      <button
        type="button"
        onClick={() => onNavigate('LOBBY')}
        className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-wide text-slate-100 hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
      >
        Ván Cược Định Mệnh
      </button>

      {/* Zone 2: Concise single-line navigation links */}
      <nav className="flex items-center gap-7 text-sm font-medium text-slate-400">
        <button
          type="button"
          onClick={() => onNavigate('LOBBY')}
          className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
            screen === 'LOBBY'
              ? 'text-slate-100 border-amber-400'
              : 'border-transparent hover:text-slate-200'
          }`}
        >
          Sảnh Đấu
        </button>
        <button
          type="button"
          onClick={() => onNavigate('SHOP')}
          className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
            screen === 'SHOP'
              ? 'text-slate-100 border-amber-400'
              : 'border-transparent hover:text-slate-200'
          }`}
        >
          Cửa Hàng
        </button>
        <button
          type="button"
          onClick={onOpenRules}
          className="transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 border-transparent hover:text-slate-200"
        >
          Luật Chơi
        </button>
      </nav>

      {/* Zone 3: Single Primary Action */}
      <div className="flex items-center shrink-0">
        {screen === 'ARENA' ? (
          <button
            type="button"
            onClick={() => onNavigate('LOBBY')}
            className="px-4 py-1.5 text-xs font-semibold text-slate-200 bg-[#1B1E28] border border-white/15 rounded-lg hover:bg-[#242836] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Rời Bàn Đấu
          </button>
        ) : (
          <button
            type="button"
            onClick={onQuickStart}
            className="px-4 py-1.5 text-xs font-bold text-slate-950 bg-amber-400 rounded-lg hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.3)]"
          >
            Vào Bàn Ngay
          </button>
        )}
      </div>
    </header>
  );
}
