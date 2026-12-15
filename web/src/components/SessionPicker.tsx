import { useEffect, useRef, useState } from 'react';

export type PickerItem = {
  id: string;
  primary: string;
  secondary?: string;
  timestamp?: number; // ms since epoch
  badge?: string; // e.g. "● live · SDK tab" or "⚡ 15 wire" (server.ListSessions / ListDevinSessions)
  badgeTitle?: string; // tooltip explaining the badge
  // Model: web.SessionPicker rule-482 / SdkSessionPicker rule-483 / DevinPanel
  // rule-484 — set when the session already has a Tab in this project's
  // workspace, e.g. "▣ tab open" or "▣ tab open · <Group>".
  open?: string;
  openTitle?: string;
  // Model: rule-485 / rule-486 / rule-487 — set when the session is live on
  // the server but has no Tab here: renders a "■ stop" button that ends the
  // server-side process without opening the session. The owner confirms,
  // calls the server and updates the row.
  onStop?: () => Promise<void>;
};

// Generic resume-session picker. Replaces the native prompt() flow which was
// effectively unusable on mobile (multi-line text gets truncated, can't tap
// rows). Both Claude and Devin Resume actions reuse this.
export function SessionPicker({
  title,
  items,
  onPick,
  onClose,
}: {
  title: string;
  items: PickerItem[];
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [stopping, setStopping] = useState<Set<string>>(new Set());

  async function stop(it: PickerItem) {
    if (!it.onStop || stopping.has(it.id)) return;
    setStopping((s) => new Set(s).add(it.id));
    try {
      await it.onStop();
    } finally {
      setStopping((s) => {
        const next = new Set(s);
        next.delete(it.id);
        return next;
      });
    }
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Auto-focus the modal so Esc works without first clicking inside.
  useEffect(() => { ref.current?.focus(); }, []);

  function fmt(ts?: number): string {
    if (!ts) return '';
    return new Date(ts).toLocaleString();
  }

  return (
    <div className="picker-backdrop" onClick={onClose}>
      <div
        className="picker-modal"
        ref={ref}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="picker-header">
          <span>{title}</span>
          <button className="picker-close" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="picker-body">
          {items.map((it) => (
            <div key={it.id} className="session-picker-row">
            <button
              className="session-picker-item"
              onClick={() => onPick(it.id)}
              title={it.id}
            >
              <div className="session-picker-item-primary">{it.primary}</div>
              {(it.secondary || it.timestamp || it.badge || it.open) && (
                <div className="session-picker-item-meta">
                  {it.badge && <span className="session-picker-item-badge" title={it.badgeTitle}>{it.badge}</span>}
                  {it.open && <span className="session-picker-item-open" title={it.openTitle}>{it.open}</span>}
                  {it.secondary && <span className="session-picker-item-secondary">{it.secondary}</span>}
                  {it.timestamp && <span className="session-picker-item-stamp">{fmt(it.timestamp)}</span>}
                </div>
              )}
            </button>
            {it.onStop && (
              <button
                className="session-picker-stop"
                disabled={stopping.has(it.id)}
                onClick={() => void stop(it)}
                title="End the server-side process for this session without opening it"
              >
                {stopping.has(it.id) ? '…' : '■ stop'}
              </button>
            )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
