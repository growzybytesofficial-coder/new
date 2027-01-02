import React, { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../utils/api.js';

const duration = seconds => [Math.floor(seconds / 60), seconds % 60]
  .map(n => String(n).padStart(2, '0')).join(':');

export default function OtpActivity({ getHeaders, canManage }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState('');
  const [now, setNow] = useState(Date.now);
  const offset = useRef(0);
  const latest = useRef(0);

  async function refresh(silent = false) {
    const request = ++latest.current;
    if (!silent) setLoading(true);
    try {
      const response = await apiFetch('/api/auth/otp-activity', { headers: getHeaders() });
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (!Array.isArray(result.items)) throw new Error();
      if (request !== latest.current) return;
      offset.current = (result.now || Date.now()) - Date.now();
      setNow(Date.now() + offset.current);
      setData(result);
      setError(false);
    } catch {
      if (request === latest.current) setError(true);
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    const clock = setInterval(() => setNow(Date.now() + offset.current), 1000);
    const poll = setInterval(() => { if (!document.hidden) refresh(true); }, 15000);
    return () => { clearInterval(clock); clearInterval(poll); latest.current++; };
  }, []);

  async function resend(item) {
    if (!window.confirm('Send a new code to the customer ending in ' + item.lastFour + '. The previous code will stop working.')) return;
    setBusy(item.id);
    setNotice('');
    try {
      const response = await apiFetch('/api/auth/otp-activity/' + item.id + '/resend', {
        method: 'POST', headers: getHeaders(),
      });
      const result = await response.json();
      setNotice(response.ok && result.success ? 'New code requested for ****' + item.lastFour :
        ([400, 409, 429].includes(response.status) && result.message) || 'Unable to resend the code.');
    } catch {
      setNotice('Resend could not be confirmed. Check activity before retrying.');
    } finally {
      await refresh(true);
      setBusy(null);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">Customer OTP activity</h1>
        <button onClick={() => refresh()} disabled={loading} className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white">
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>
      {error && <p role="alert" className="text-red-700">Unable to refresh. Displayed activity may be outdated.</p>}
      {notice && <p role="status" className="rounded-lg bg-slate-100 p-3 text-sm">{notice}</p>}
      {data && <>
        <p className="text-sm text-slate-600">{data.sms ? 'SMS (MSG91)' : data.whatsapp ? 'WhatsApp' : 'Email'} &middot; Latest 100 requests in 30 days &middot; Updates every 15 seconds</p>
        <p className="text-xs text-slate-500">Accepted means queued. {data.receiptsEnabled ? 'Delivery updates appear when receipts arrive.' : 'Delivery receipts are not connected.'} Verified means the customer entered the correct code.</p>
        {!data.items.length && <p>No customer OTP requests yet.</p>}
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {data.items.map(item => {
            const seconds = Math.max(0, Math.ceil((item.expiresAtMs - now) / 1000));
            const wait = Math.max(0, Math.ceil((item.retryAt - now) / 1000));
            const waiting = item.verification === 'Awaiting code';
            const state = waiting && !seconds ? 'Expired' : item.verification;
            return (
              <li key={item.id} className="flex flex-wrap items-center gap-4 p-4 text-sm">
                <div className="min-w-0 flex-[1_1_230px]">
                  <p className="break-all font-semibold">{item.email}</p>
                  <p className="text-slate-600">****{item.lastFour} &middot; {item.purpose === 'register' ? 'Sign up' : 'Login'}{item.resent ? ' (resend)' : ''} &middot; {item.channel}</p>
                  <p className="text-xs text-slate-500">{new Date(Number(item.createdMs)).toLocaleString('en-IN')}</p>
                </div>
                <div className="min-w-24">
                  <p className="text-xs text-slate-500">Delivery</p>
                  <p className={item.status === 'Failed' ? 'text-red-700' : item.status === 'Delivered' ? 'text-green-700' : 'text-amber-700'}>{item.status}</p>
                  {item.failureReason && <p className="text-xs text-red-700 break-words">{item.failureReason}</p>}
                </div>
                <div className="min-w-36">
                  <p className="text-xs text-slate-500">Verification</p>
                  <p className={state === 'Verified' ? 'text-green-700' : 'text-slate-700'}>{state}</p>
                  {waiting && seconds > 0 && <p className="text-xs tabular-nums">Expires in {duration(seconds)}</p>}
                  {item.verifiedMs && <p className="text-xs text-slate-500">{new Date(Number(item.verifiedMs)).toLocaleTimeString('en-IN')}</p>}
                </div>
                {canManage && waiting && seconds > 0 && (
                  <button disabled={error || busy !== null || !item.remaining || wait > 0}
                    onClick={() => resend(item)} className="rounded-lg bg-slate-900 px-3 py-3 text-xs font-bold text-white disabled:bg-slate-100 disabled:text-slate-500">
                    {busy === item.id ? 'Sending...' : !item.remaining ? 'Resend unavailable' : wait ? 'Resend in ' + wait + 's' : 'Resend OTP'}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </>}
    </section>
  );
}
