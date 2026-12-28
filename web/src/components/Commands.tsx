import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEphemeralApps } from '../hooks/useEphemeralApps';
import { Icon, type SymbolName } from './Icon';
import { Dialog } from './Dialog';
type Action = { label: string; meta: string; icon: SymbolName; run: () => void };
export function Commands({
  close,
  theme,
  create,
}: {
  close: () => void;
  theme: () => void;
  create: () => void;
}) {
  const { data } = useEphemeralApps();
  const nav = useNavigate();
  const [query, set] = useState(''),
    [cursor, select] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const commands: Action[] = [
    { label: 'Create environment', icon: 'plus', meta: 'Action', run: create },
    { label: 'Environments', icon: 'layers', meta: 'Page', run: () => nav('/environments') },
    { label: 'Settings', icon: 'settings', meta: 'Page', run: () => nav('/settings') },
    { label: 'Switch theme', icon: 'moon', meta: 'Appearance', run: theme },
    ...(data || []).map((a) => {
      const ns = a.metadata.namespace || 'default';
      return {
        label: a.metadata.name,
        meta: ns,
        icon: 'box' as const,
        run: () =>
          nav(
            '/environments/' +
              encodeURIComponent(a.metadata.name) +
              '?namespace=' +
              encodeURIComponent(ns),
          ),
      };
    }),
  ];
  const filtered = commands.filter((c) =>
    (c.label + ' ' + c.meta).toLowerCase().includes(query.toLowerCase().trim()),
  );
  const active = Math.max(0, Math.min(cursor, filtered.length - 1));
  useEffect(() => {
    input.current?.focus();
  }, []);
  useEffect(() => {
    document.getElementById('cmd-' + active)?.scrollIntoView({ block: 'nearest' });
  }, [active, query]);
  function execute(c: Action) {
    close();
    c.run();
  }
  return (
    <Dialog title="Jump to" close={close}>
      <div className="palette">
        <input
          className="cat-control"
          ref={input}
          role="combobox"
          aria-label="Find a command or environment"
          placeholder="Search environments and actions…"
          autoComplete="off"
          aria-controls="choices"
          aria-expanded="true"
          aria-activedescendant={filtered.length ? 'cmd-' + active : undefined}
          value={query}
          onChange={(e) => {
            set(e.target.value);
            select(0);
          }}
          onKeyDown={(e) => {
            if (!filtered.length) return;
            if (e.key === 'Enter') {
              e.preventDefault();
              execute(filtered[active]);
            }
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              select(
                (active + filtered.length + (e.key === 'ArrowDown' ? 1 : -1)) % filtered.length,
              );
            }
          }}
        />
        <div role="listbox" aria-label="Commands" id="choices">
          {filtered.map((c, i) => (
            <div
              key={i}
              id={'cmd-' + i}
              role="option"
              aria-selected={active === i}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execute(c)}
            >
              <Icon name={c.icon} />
              <strong>{c.label}</strong>
              <small>{c.meta}</small>
            </div>
          ))}
        </div>
        {!filtered.length && <p role="status">No matches found.</p>}
        <small>↑ ↓ Navigate　 Enter Select　 Esc Close</small>
      </div>
    </Dialog>
  );
}
