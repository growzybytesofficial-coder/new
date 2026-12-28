import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from '../utils/api.js';

// The customer and order tables are authoritative, even when the result is empty.
export default function useLiveRecords(path, field, enabled, session, view) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(null);

  const refresh = useCallback(async () => {
    if (!enabled || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setLoading(true);
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const res = await apiFetch(path, { cache: 'no-store', signal: controller.signal });
      const data = await res.json();
      if (!res.ok || !data.success || !Array.isArray(data[field])) {
        throw new Error(data.message || `Request failed (${res.status})`);
      }
      if (pending.current !== controller) return;
      setRecords(data[field]);
      setError('');
    } catch (err) {
      if (pending.current === controller) {
        setError(controller.signal.aborted ? 'Request timed out.' : err.message);
      }
    } finally {
      clearTimeout(timeout);
      if (pending.current === controller) {
        pending.current = null;
        setLoading(false);
      }
    }
  }, [enabled, path, field]);

  useEffect(() => {
    setRecords([]);
    setError('');
    setLoading(false);
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  }, [session, enabled]);

  useEffect(() => {
    if (!enabled) return;
    const sync = () => { if (!document.hidden) refresh(); };
    sync();
    const timer = window.setInterval(sync, 15000);
    window.addEventListener('focus', sync);
    window.addEventListener('online', sync);
    window.addEventListener('itsaathi-refresh-records', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', sync);
      window.removeEventListener('online', sync);
      window.removeEventListener('itsaathi-refresh-records', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [enabled, refresh, session, view]);

  return [records, setRecords, loading, error, refresh];
}
