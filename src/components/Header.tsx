import { useState, useRef, useEffect } from 'react';
import { User } from 'firebase/auth';
import { Bookmark, Heart, LogIn, LogOut, Flame } from 'lucide-react';
import { getChaosLabel } from '../lib/curatedMedia';

interface HeaderProps {
  chaosLevel: number;
  onChaosChange: (value: number) => void;
  pinnedCount: number;
  savedCount: number;
  user: User | null;
  authReady: boolean;
  onOpenItinerary: () => void;
  onOpenSaved: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onResetHome: () => void;
}

export function Header({
  chaosLevel,
  onChaosChange,
  pinnedCount,
  savedCount,
  user,
  authReady,
  onOpenItinerary,
  onOpenSaved,
  onSignIn,
  onSignOut,
  onResetHome,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const label = getChaosLabel(chaosLevel);
  const fillBg = `linear-gradient(to right, #E05A47 0%, #E05A47 ${chaosLevel}%, rgba(26,26,26,0.14) ${chaosLevel}%, rgba(26,26,26,0.14) 100%)`;

  return (
    <header className="h-16 px-4 sm:px-6 lg:px-7 bg-[#FAF9F6]/90 backdrop-blur-md border-b border-[#E5DFD5] flex items-center justify-between gap-4 sm:gap-6 shrink-0 z-40 relative">
      {/* Brand Wordmark */}
      <button
        type="button"
        onClick={onResetHome}
        className="font-serif text-[22px] sm:text-2xl font-semibold tracking-tight text-[#1A1A1A] hover:text-[#E05A47] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E05A47]/40 rounded"
      >
        DriftCanvas
      </button>

      {/* Center Tactile Spontaneity / Chaos Dial */}
      <div className="hidden md:flex items-center gap-3.5 max-w-[360px] w-full">
        <span className="text-[11px] font-medium text-[#665F56] whitespace-nowrap shrink-0">
          Optimized
        </span>
        <div className="relative flex-1 flex items-center">
          <input
            type="range"
            min={0}
            max={100}
            value={chaosLevel}
            onChange={(e) => onChaosChange(Number(e.target.value))}
            aria-label="Spontaneity and Chaos Dial"
            className="chaos-slider w-full"
            style={{ background: fillBg }}
          />
        </div>
        <div className="flex items-center gap-1.5 whitespace-nowrap shrink-0 min-w-[138px] justify-end">
          {chaosLevel >= 75 && <Flame className="w-3.5 h-3.5 text-[#E05A47]" />}
          <span className="font-mono tabular-nums text-[12px] font-medium text-[#1A1A1A]">
            {chaosLevel}%
          </span>
          <span className="text-[11px] text-[#665F56]">{label}</span>
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={onOpenSaved}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1A1A1A] hover:bg-[#F2EEE7] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E05A47]/40"
        >
          <Bookmark className="w-3.5 h-3.5 text-[#665F56]" />
          <span className="hidden sm:inline">Saved</span>
          {user && savedCount > 0 && (
            <span className="font-mono tabular-nums text-[11px] text-[#665F56]">
              {savedCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenItinerary}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E05A47]/40 ${
            pinnedCount > 0
              ? 'bg-[#1A1A1A] text-[#FAF9F6] hover:bg-[#2C2C2C]'
              : 'bg-[#F2EEE7] text-[#1A1A1A] hover:bg-[#E9E3D8]'
          }`}
        >
          <Heart
            className={`w-3.5 h-3.5 ${
              pinnedCount > 0 ? 'fill-[#E05A47] text-[#E05A47]' : 'text-[#665F56]'
            }`}
          />
          <span>Pocket Trip</span>
          <span
            className={`font-mono tabular-nums text-[11px] ${
              pinnedCount > 0 ? 'text-[#FAF9F6]/80' : 'text-[#665F56]'
            }`}
          >
            {pinnedCount}
          </span>
        </button>

        {/* Auth Control */}
        {authReady && !user ? (
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#FAF9F6] bg-[#E05A47] hover:bg-[#C84836] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E05A47]/50"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign in</span>
          </button>
        ) : user ? (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Account menu"
              className="flex items-center justify-center w-9 h-9 rounded-full overflow-hidden border border-[#E5DFD5] bg-[#F2EEE7] hover:border-[#E05A47] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E05A47]/40"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Traveler'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs font-semibold text-[#1A1A1A]">
                  {(user.displayName || user.email || 'T').charAt(0).toUpperCase()}
                </span>
              )}
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-60 bg-[#FAF9F6] border border-[#E5DFD5] rounded-2xl shadow-xl p-3 z-50">
                <div className="px-2 pb-2.5 mb-2 border-b border-[#E5DFD5]">
                  <p className="text-sm font-medium text-[#1A1A1A] truncate">
                    {user.displayName || 'Traveler'}
                  </p>
                  <p className="text-xs text-[#665F56] truncate">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSaved();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-[#1A1A1A] hover:bg-[#F2EEE7] rounded-lg transition-colors cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5 text-[#665F56]" />
                  <span>My Saved Itineraries</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onSignOut();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-[#C84836] hover:bg-[#E05A47]/10 rounded-lg transition-colors cursor-pointer mt-0.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </header>
  );
}
