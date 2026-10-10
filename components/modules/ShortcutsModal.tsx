"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Command, Keyboard, CornerDownLeft, MoveRight } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { TABS, type TabId } from "@/lib/navigation";
import { cn } from "@/lib/utils";

interface ShortcutsLayerProps {
  onNavigate: (tab: TabId) => void;
}

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: "1 – 7", action: "Jump to a studio tab" },
  { keys: "Ctrl/Cmd + K", action: "Open command palette" },
  { keys: "?", action: "Show shortcuts" },
  { keys: "Esc", action: "Close dialogs" },
];

export function ShortcutsLayer({ onNavigate }: ShortcutsLayerProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TABS;
    return TABS.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.shortLabel.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q),
    );
  }, [query]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuery("");
        setHighlight(0);
        setPaletteOpen((v) => !v);
        return;
      }
      if (typing) return;
      if (e.key === "?") {
        e.preventDefault();
        setHelpOpen(true);
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= TABS.length) {
        e.preventDefault();
        onNavigate(TABS[num - 1].id);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onNavigate]);

  useEffect(() => {
    if (paletteOpen) {
      const t = setTimeout(() => inputRef.current?.focus(), 30);
      return () => clearTimeout(t);
    }
  }, [paletteOpen]);

  function goTo(tab: TabId) {
    onNavigate(tab);
    setPaletteOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter" && results[highlight]) {
      e.preventDefault();
      goTo(results[highlight].id);
    }
  }

  return (
    <>
      <Modal
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        title="Command Palette"
        description="Jump to any studio module."
        hideClose
      >
        <div className="relative">
          <Command className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHighlight(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search modules..."
            className="input-base pl-9 pr-3"
          />
        </div>
        <div className="mt-3 max-h-72 overflow-y-auto">
          {results.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-ink-500">No matching modules.</p>
          ) : (
            <ul className="space-y-1">
              {results.map((tab, i) => (
                <li key={tab.id}>
                  <button
                    onClick={() => goTo(tab.id)}
                    onMouseEnter={() => setHighlight(i)}
                    className={cn(
                      "btn-press focus-ring flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                      i === highlight ? "bg-gold-500/10" : "hover:bg-ink-50",
                    )}
                  >
                    <tab.icon className={cn("h-4 w-4", i === highlight ? "text-gold-400" : "text-ink-500")} />
                    <span className="flex-1">
                      <span className="block text-sm font-medium text-ink-700">{tab.label}</span>
                      <span className="block text-xs text-ink-500">{tab.description}</span>
                    </span>
                    {i === highlight && <CornerDownLeft className="h-3.5 w-3.5 text-gold-400" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="mt-4 flex items-center gap-4 border-t border-ink-200 pt-3 text-[11px] text-ink-500">
          <span className="flex items-center gap-1.5">
            <CornerDownLeft className="h-3 w-3" /> select
          </span>
          <span className="flex items-center gap-1.5">
            <MoveRight className="h-3 w-3 rotate-90" />
            <MoveRight className="h-3 w-3 -rotate-90" /> navigate
          </span>
          <span className="ml-auto">Esc to close</span>
        </div>
      </Modal>

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Keyboard Shortcuts"
        description="Move through the studio without touching the mouse."
        hideClose
      >
        <ul className="space-y-2.5">
          {SHORTCUTS.map((s) => (
            <li key={s.keys} className="flex items-center justify-between gap-4">
              <span className="text-sm text-ink-600">{s.action}</span>
              <kbd className="inline-flex items-center gap-1 rounded-md border border-ink-200 bg-ink-50 px-2 py-1 font-mono text-xs text-ink-700">
                {s.keys}
              </kbd>
            </li>
          ))}
        </ul>
        <p className="mt-5 flex items-center gap-2 border-t border-ink-200 pt-4 text-xs text-ink-500">
          <Keyboard className="h-4 w-4" /> Press ? anywhere to reopen this list.
        </p>
      </Modal>
    </>
  );
}
