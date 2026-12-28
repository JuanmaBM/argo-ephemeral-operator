import { useEffect, useState } from 'react';
export function notify(message: string) {
  window.dispatchEvent(new CustomEvent('argo:notice', { detail: message }));
}
export function Feedback() {
  const [message, set] = useState('');
  useEffect(() => {
    let timer: number;
    function show(e: Event) {
      set((e as CustomEvent<string>).detail);
      clearTimeout(timer);
      timer = window.setTimeout(() => set(''), 6500);
    }
    window.addEventListener('argo:notice', show);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('argo:notice', show);
    };
  }, []);
  return (
    <div className="cat-toasts" role="status">
      {message && (
        <div className="cat-toast">
          {message}
          <button aria-label="Dismiss notification" onClick={() => set('')}>
            ×
          </button>
        </div>
      )}
    </div>
  );
}
export function Loading() {
  return (
    <div className="cat-panel" role="status">
      Loading environment data…
      {[1, 2, 3, 4].map((i) => (
        <span key={i} className={i % 2 ? 'cat-skeleton' : 'cat-skeleton cat-skeleton-short'} />
      ))}
    </div>
  );
}
export function Countdown({ date }: { date: string }) {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const left = Math.ceil((Date.parse(date) - now) / 1000);
  if (!Number.isFinite(left)) return <>Unknown</>;
  const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');
  return (
    <time
      dateTime={date}
      title={new Date(date).toLocaleString()}
      className={left < 3600 ? 'urgent' : ''}
    >
      {left <= 0
        ? 'Expired'
        : (left >= 86400 ? Math.floor(left / 86400) + 'd ' : '') +
          pad((left / 3600) % 24) +
          ':' +
          pad((left / 60) % 60) +
          ':' +
          pad(left % 60)}
    </time>
  );
}
