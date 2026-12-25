import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUp, MapPin, Compass, SlidersHorizontal } from 'lucide-react';
import { EditorialEntry } from '../types';
import { getChaosLabel } from '../lib/curatedMedia';

interface ConversationFlowProps {
  entries: EditorialEntry[];
  chaosLevel: number;
  isGenerating: boolean;
  onChaosChange: (value: number) => void;
  onSendPrompt: (text: string) => void;
  onJumpToLocation: (id: string) => void;
}

const STARTER_PROMPTS = [
  'A chaotic 2-day misty hill getaway with zero tourist traps',
  '48 hours of midnight street food roulette in Osaka',
  'A slow coastal train escape through Liguria with hidden cafes',
];

const VIBE_CHIPS = [
  'Hidden misty spots',
  'Street food roulette',
  'Zero-plan road trip',
  'Pull up the map',
  'Surprise detour',
];

export function ConversationFlow({
  entries,
  chaosLevel,
  isGenerating,
  onChaosChange,
  onSendPrompt,
  onJumpToLocation,
}: ConversationFlowProps) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const hasConversation = entries.length > 0;

  useEffect(() => {
    if (scrollRef.current && hasConversation) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [entries, isGenerating, hasConversation]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isGenerating) return;
    setInput('');
    onSendPrompt(trimmed);
  };

  // Show contextual follow-ups from latest assistant entry if available
  const latestFollowUps = [...entries]
    .reverse()
    .find((entry) => entry.role === 'assistant' && entry.followUps && entry.followUps.length > 0)
    ?.followUps;

  const chipsToShow =
    hasConversation && latestFollowUps && latestFollowUps.length > 0
      ? [...latestFollowUps, 'Pull up the map', 'Open Pocket Trip']
      : VIBE_CHIPS;

  return (
    <aside className="relative h-full w-full bg-[#FAF9F6] border-l border-[#E5DFD5] flex flex-col overflow-hidden">
      {/* Mobile Spontaneity Dial (shown only on <md screens where header hides slider) */}
      <div className="md:hidden px-5 py-2.5 border-b border-[#E5DFD5] bg-[#FAF9F6] flex items-center gap-3 shrink-0">
        <SlidersHorizontal className="w-3.5 h-3.5 text-[#E05A47] shrink-0" />
        <input
          type="range"
          min={0}
          max={100}
          value={chaosLevel}
          onChange={(e) => onChaosChange(Number(e.target.value))}
          aria-label="Spontaneity Dial"
          className="chaos-slider flex-1"
          style={{
            background: `linear-gradient(to right, #E05A47 ${chaosLevel}%, rgba(26,26,26,0.14) ${chaosLevel}%)`,
          }}
        />
        <span className="font-mono tabular-nums text-[11px] text-[#1A1A1A] whitespace-nowrap shrink-0">
          {chaosLevel}% {getChaosLabel(chaosLevel)}
        </span>
      </div>

      {/* Main Content Area: Centered Hero Prompt vs Scrolling Editorial Feed */}
      {!hasConversation ? (
        <div className="flex-1 overflow-y-auto editorial-scroll px-6 sm:px-9 lg:px-10 py-10 flex flex-col justify-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[460px] mx-auto space-y-8"
          >
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-[#E05A47]">
                Issue 01 · Interactive Travel Editor
              </p>
              <h2 className="font-serif text-[32px] sm:text-[38px] leading-[1.1] font-medium text-[#1A1A1A] tracking-tight [text-wrap:balance]">
                Skip the checklist. Follow the impulse.
              </h2>
              <p className="text-sm text-[#665F56] leading-relaxed">
                Tell me a mood, ask me to pull up the map, open your trip drawer, or crank the chaos dial. The stage reacts live.
              </p>
            </div>

            {/* Centered Floating Command Prompt Pill */}
            <motion.div layoutId="drift-command-dock" className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {VIBE_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => onSendPrompt(chip)}
                    disabled={isGenerating}
                    className="px-3 py-1.5 rounded-full text-[11.5px] font-medium bg-[#F2EEE7] text-[#1A1A1A] hover:bg-[#E05A47] hover:text-white transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <form
                onSubmit={handleSubmit}
                className="relative flex items-center bg-white border border-[#E5DFD5] rounded-full shadow-[0_10px_32px_rgba(26,26,26,0.07)] pl-5 pr-2 py-2 focus-within:border-[#E05A47] focus-within:ring-2 focus-within:ring-[#E05A47]/15 transition-all"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Dream up a detour or tell me what to open…"
                  className="flex-1 bg-transparent text-sm text-[#1A1A1A] placeholder:text-[#8A8277] focus:outline-none min-w-0"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isGenerating}
                  aria-label="Send prompt"
                  className="w-10 h-10 rounded-full bg-[#1A1A1A] text-[#FAF9F6] hover:bg-[#E05A47] disabled:bg-[#E5DFD5] disabled:text-[#8A8277] flex items-center justify-center transition-colors shrink-0 ml-2 cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              </form>
            </motion.div>

            {/* 3 Clickable Editorial Starter Prompts */}
            <div className="pt-2 space-y-2.5 border-t border-[#E5DFD5]">
              <p className="text-[11px] font-medium text-[#665F56] pt-2">
                Or start with an issue prompt
              </p>
              <div className="divide-y divide-[#E5DFD5]">
                {STARTER_PROMPTS.map((starter, i) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => onSendPrompt(starter)}
                    disabled={isGenerating}
                    className="group w-full py-3.5 text-left flex items-baseline gap-3.5 hover:pl-1.5 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <span className="font-mono tabular-nums text-[11px] text-[#E05A47] shrink-0">
                      0{i + 1}
                    </span>
                    <span className="font-serif text-[16.5px] leading-snug text-[#1A1A1A] group-hover:text-[#E05A47] transition-colors">
                      {starter}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      ) : (
        <>
          {/* Editorial Response Stream */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto editorial-scroll px-5 sm:px-7 lg:px-8 pt-6 pb-4 space-y-5"
          >
            <AnimatePresence initial={false}>
              {entries.map((entry) =>
                entry.role === 'user' ? (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className="flex justify-end"
                  >
                    <div className="max-w-[85%] text-right">
                      <p className="text-[11px] text-[#8A8277] font-mono tabular-nums mb-1">
                        You · {entry.chaosLevel}% spontaneity
                      </p>
                      <p className="text-[14.5px] font-medium text-[#1A1A1A] leading-relaxed">
                        “{entry.text}”
                      </p>
                    </div>
                  </motion.div>
                ) : (
                  <motion.article
                    key={entry.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 280, damping: 28 }}
                    className={`rounded-2xl p-5 sm:p-6 border ${
                      entry.isError
                        ? 'bg-[#FFF5F3] border-[#E05A47]/35 text-[#8F2D20]'
                        : 'bg-white border-[#E5DFD5] text-[#1A1A1A] shadow-[0_6px_24px_rgba(26,26,26,0.04)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#665F56] mb-2">
                      <span className="font-medium text-[#E05A47]">
                        {entry.isError ? 'Dispatch note' : 'DriftCanvas Dispatch'}
                      </span>
                      <span className="font-mono tabular-nums">
                        {getChaosLabel(entry.chaosLevel)}
                      </span>
                    </div>

                    {entry.title && (
                      <h3 className="font-serif text-[21px] leading-snug font-semibold tracking-tight mb-2">
                        {entry.title}
                      </h3>
                    )}

                    <p className="text-[14px] leading-[1.65] text-[#3A352F]">{entry.text}</p>

                    {entry.actionNote && (
                      <div className="mt-3.5 pt-3 border-t border-[#E5DFD5] flex items-center gap-1.5 text-[11.5px] font-medium text-[#E05A47]">
                        <Compass className="w-3.5 h-3.5 shrink-0" />
                        <span>{entry.actionNote}</span>
                      </div>
                    )}

                    {entry.locations && entry.locations.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-[#E5DFD5] flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        {entry.locations.map((loc) => (
                          <button
                            key={loc.id}
                            type="button"
                            onClick={() => onJumpToLocation(loc.id)}
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#1A1A1A] hover:text-[#E05A47] transition-colors cursor-pointer"
                          >
                            <MapPin className="w-3 h-3 text-[#E05A47]" />
                            <span className="underline decoration-[#E5DFD5] underline-offset-4 hover:decoration-[#E05A47]">
                              {loc.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.article>
                )
              )}

              {isGenerating && (
                <motion.div
                  key="generating-card"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-white border border-[#E5DFD5] rounded-2xl p-5 sm:p-6 space-y-3"
                >
                  <p className="text-[11px] font-medium text-[#E05A47]">Drafting next dispatch…</p>
                  <div className="h-5 w-3/5 bg-[#F2EEE7] rounded animate-pulse" />
                  <div className="space-y-2">
                    <div className="h-3.5 w-full bg-[#F2EEE7] rounded animate-pulse" />
                    <div className="h-3.5 w-4/5 bg-[#F2EEE7] rounded animate-pulse" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Floating Glided Command Dock at Bottom */}
          <motion.div
            layoutId="drift-command-dock"
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            className="shrink-0 px-5 sm:px-7 lg:px-8 pt-3 pb-5 bg-gradient-to-t from-[#FAF9F6] via-[#FAF9F6] to-[#FAF9F6]/0 space-y-2.5"
          >
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {chipsToShow.slice(0, 4).map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => onSendPrompt(chip)}
                  disabled={isGenerating}
                  className="px-3 py-1.5 rounded-full text-[11px] font-medium bg-[#F2EEE7] text-[#1A1A1A] hover:bg-[#E05A47] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {chip}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleSubmit}
              className="relative flex items-center bg-white border border-[#E5DFD5] rounded-full shadow-[0_10px_30px_rgba(26,26,26,0.08)] pl-5 pr-2 py-1.5 focus-within:border-[#E05A47] focus-within:ring-2 focus-within:ring-[#E05A47]/15 transition-all"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Shift cities, ask for the map, or add a detour…"
                className="flex-1 bg-transparent text-sm text-[#1A1A1A] placeholder:text-[#8A8277] focus:outline-none min-w-0"
              />
              <button
                type="submit"
                disabled={!input.trim() || isGenerating}
                aria-label="Send prompt"
                className="w-9 h-9 rounded-full bg-[#1A1A1A] text-[#FAF9F6] hover:bg-[#E05A47] disabled:bg-[#E5DFD5] disabled:text-[#8A8277] flex items-center justify-center transition-colors shrink-0 ml-2 cursor-pointer"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        </>
      )}
    </aside>
  );
}
