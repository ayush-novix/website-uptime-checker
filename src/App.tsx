import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  Lock,
  LockOpen,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { CheckRow, SslInfo, UptimeResult } from '@/types';
import { MonitorAlertsCard } from '@/components/MonitorAlertsCard';

function timeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function formatStatus(row: { status_code: number | null; error_message: string | null }): string {
  if (row.error_message) return row.error_message;
  if (row.status_code) return `HTTP ${row.status_code}`;
  return '—';
}

type SslState = 'ok' | 'warning' | 'error' | 'unknown';

function sslState(ssl: SslInfo): SslState {
  if (ssl.sslValid && ssl.sslDaysLeft != null) {
    return ssl.sslDaysLeft <= 30 ? 'warning' : 'ok';
  }
  if (ssl.sslValid === false) return 'error';
  return 'unknown';
}

function SslBadge({ state, children }: { state: SslState; children: React.ReactNode }) {
  const styles: Record<SslState, string> = {
    ok: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    warning: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    error: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
    unknown: 'border-slate-600/60 bg-slate-700/30 text-slate-400',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium ${styles[state]}`}>
      {children}
    </span>
  );
}

function SslSection({ ssl, domain }: { ssl: SslInfo; domain: string }) {
  const state = sslState(ssl);
  const expiryLabel = ssl.sslExpiresAt
    ? new Date(ssl.sslExpiresAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : null;
  return (
    <div
      className={`mt-6 overflow-hidden rounded-2xl border ${
        state === 'ok'
          ? 'border-emerald-500/40 bg-emerald-500/5'
          : state === 'warning'
            ? 'border-amber-500/40 bg-amber-500/5'
            : state === 'error'
              ? 'border-rose-500/40 bg-rose-500/5'
              : 'border-slate-700 bg-slate-800/40'
      }`}
    >
      <div className="flex flex-col gap-3 p-6 sm:flex-row sm:items-center">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
            state === 'ok'
              ? 'bg-emerald-500/20'
              : state === 'warning'
                ? 'bg-amber-500/20'
                : state === 'error'
                  ? 'bg-rose-500/20'
                  : 'bg-slate-700/40'
          }`}
        >
          {state === 'ok' ? (
            <Lock className="h-6 w-6 text-emerald-400" />
          ) : state === 'warning' ? (
            <AlertTriangle className="h-6 w-6 text-amber-400" />
          ) : state === 'error' ? (
            <LockOpen className="h-6 w-6 text-rose-400" />
          ) : (
            <ShieldAlert className="h-6 w-6 text-slate-400" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-lg font-semibold">SSL & Security</h3>
            {state === 'ok' && (
              <SslBadge state="ok">
                <ShieldCheck className="h-4 w-4" />
                Secure
              </SslBadge>
            )}
            {state === 'warning' && (
              <SslBadge state="warning">
                <AlertTriangle className="h-4 w-4" />
                Expiring soon
              </SslBadge>
            )}
            {state === 'error' && (
              <SslBadge state="error">
                <ShieldAlert className="h-4 w-4" />
                Invalid / missing
              </SslBadge>
            )}
            {state === 'unknown' && <SslBadge state="unknown">Unknown</SslBadge>}
          </div>
          <p className="mt-1 text-sm text-slate-400">
            {state === 'ok' &&
              `Valid SSL certificate for ${domain}, issued by ${ssl.sslIssuer ?? 'unknown issuer'}.`}
            {state === 'warning' &&
              `Certificate expires in ${ssl.sslDaysLeft} day${ssl.sslDaysLeft === 1 ? '' : 's'} — time to renew.`}
            {state === 'error' && (ssl.sslError ?? 'SSL certificate is invalid or missing.')}
            {state === 'unknown' && 'SSL details could not be determined for this domain.'}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-3 divide-x divide-slate-700/60 border-t border-slate-700/60 bg-slate-900/40 text-center">
        <div className="p-4">
          <p className="text-xs uppercase tracking-wide text-slate-500">HTTPS</p>
          <p className={`mt-1 font-semibold ${ssl.usesHttps ? 'text-emerald-400' : 'text-rose-400'}`}>
            {ssl.usesHttps ? 'Yes' : 'No'}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs uppercase tracking-wide text-slate-500">Issuer</p>
          <p className="mt-1 truncate font-semibold" title={ssl.sslIssuer ?? undefined}>
            {ssl.sslIssuer ?? '—'}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs uppercase tracking-wide text-slate-500">Expires</p>
          <p className="mt-1 font-semibold">
            {expiryLabel ?? '—'}
            {ssl.sslDaysLeft != null && (
              <span className="ml-1 text-xs font-normal text-slate-500">({ssl.sslDaysLeft}d)</span>
            )}
          </p>
        </div>
      </div>
      {ssl.sslError && state !== 'error' && (
        <p className="border-t border-slate-700/60 bg-slate-900/40 p-3 text-center text-sm text-slate-400">
          {ssl.sslError}
        </p>
      )}
    </div>
  );
}

export default function App() {
  const [domain, setDomain] = useState('');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<UptimeResult | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [history, setHistory] = useState<CheckRow[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    const { data, error } = await supabase
      .from('uptime_checks')
      .select('*')
      .order('checked_at', { ascending: false })
      .limit(15);
    if (!error && data) {
      setHistory(data as CheckRow[]);
    }
    setHistoryLoading(false);
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const checkDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!domain.trim() || checking) return;
    setChecking(true);
    setCheckError(null);
    setResult(null);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/check-uptime`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ domain }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setCheckError(data?.error ?? 'Something went wrong. Please try again.');
      } else {
        setResult(data as UptimeResult);
        loadHistory();
      }
    } catch {
      setCheckError('Network error. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  const upCount = history.filter((h) => h.is_up).length;
  const totalCount = history.length;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
        <header className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/60 px-4 py-1.5 text-sm text-slate-300">
            <img src="/website%20logo.webp" alt="SitePulse" className="h-5 w-5 rounded" /> SitePulse
          </div>
          <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-5xl">
            Is your site <span className="text-emerald-400">live</span> or{' '}
            <span className="text-rose-400">down</span>?
          </h1>
          <p className="mt-3 text-slate-400">
            Enter any domain and instantly see if it's up, plus response time and recent history.
          </p>
        </header>

        <form onSubmit={checkDomain} className="mt-10">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Globe className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="example.com"
                autoFocus
                className="w-full rounded-xl border border-slate-700 bg-slate-800/80 py-4 pl-12 pr-4 text-lg text-slate-100 placeholder-slate-500 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <button
              type="submit"
              disabled={checking || !domain.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-8 py-4 text-lg font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {checking ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Checking...
                </>
              ) : (
                <>
                  <Search className="h-5 w-5" />
                  Check
                </>
              )}
            </button>
          </div>
        </form>

        {checkError && (
          <div className="mt-6 flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-amber-300">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            {checkError}
          </div>
        )}

        {checking && (
          <div className="mt-8 rounded-2xl border border-slate-700 bg-slate-800/50 p-8 text-center text-slate-400">
            Pinging <span className="font-medium text-slate-200">{domain.trim()}</span> ...
          </div>
        )}

        {result && !checking && (
          <>
            <div
              className={`mt-8 overflow-hidden rounded-2xl border ${
                result.isUp
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-rose-500/40 bg-rose-500/10'
              }`}
            >
              <div className="flex flex-col items-center gap-3 p-8 text-center sm:flex-row sm:text-left">
                <div
                  className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full ${
                    result.isUp ? 'bg-emerald-500/20' : 'bg-rose-500/20'
                  }`}
                >
                  {result.isUp ? (
                    <CheckCircle2 className="h-9 w-9 text-emerald-400" />
                  ) : (
                    <XCircle className="h-9 w-9 text-rose-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`text-2xl font-bold ${result.isUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {result.isUp ? 'Site is UP' : 'Site is DOWN'}
                  </p>
                  <p className="mt-1 truncate text-slate-300">{result.domain}</p>
                </div>
                {result.isUp && (
                  <a
                    href={`https://${result.domain}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 px-4 py-2 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/10"
                  >
                    Visit site
                    <ArrowRight className="h-4 w-4" />
                  </a>
                )}
              </div>
              <div className="grid grid-cols-3 divide-x divide-slate-700 border-t border-slate-700/60 bg-slate-900/40 text-center">
                <div className="p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Status code</p>
                  <p className="mt-1 font-semibold">{result.statusCode ?? '—'}</p>
                </div>
                <div className="p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Response time</p>
                  <p className="mt-1 font-semibold">{result.responseTimeMs} ms</p>
                </div>
                <div className="p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Checked</p>
                  <p className="mt-1 font-semibold">{timeAgo(result.checkedAt)}</p>
                </div>
              </div>
              {result.errorMessage && (
                <p className="border-t border-slate-700/60 bg-slate-900/40 p-4 text-center text-sm text-rose-300">
                  {result.errorMessage}
                </p>
              )}
            </div>
            <SslSection ssl={result.ssl} domain={result.domain} />
          </>
        )}
<MonitorAlertsCard />
        <section className="mt-12">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Clock className="h-5 w-5 text-slate-400" />
              Recent checks
            </h2>
            <button
              onClick={loadHistory}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-400 transition hover:border-slate-500 hover:text-slate-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>

          {historyLoading ? (
            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-800/40 p-8 text-center text-slate-500">
              Loading history...
            </div>
          ) : history.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-700 bg-slate-800/30 p-8 text-center text-slate-500">
              No checks yet. Check a domain above to see it here.
            </div>
          ) : (
            <>
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4 text-center">
                  <p className="text-2xl font-bold text-slate-100">{totalCount}</p>
                  <p className="text-xs uppercase tracking-wide text-slate-500">Total checks</p>
                </div>
                <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4 text-center">
                  <p className="text-2xl font-bold text-emerald-400">{upCount}</p>
                  <p className="text-xs uppercase tracking-wide text-slate-500">Up</p>
                </div>
                <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4 text-center">
                  <p className="text-2xl font-bold text-rose-400">{totalCount - upCount}</p>
                  <p className="text-xs uppercase tracking-wide text-slate-500">Down</p>
                </div>
              </div>

              <ul className="mt-4 divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800 bg-slate-800/40">
                {history.map((row) => (
                  <li key={row.id} className="flex items-center gap-3 px-4 py-3">
                    {row.is_up ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 truncate font-medium text-slate-200">
                        <span className="truncate">{row.domain}</span>
                        {row.ssl_valid != null &&
                          (row.ssl_valid ? (
                            <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-label="SSL valid" />
                          ) : (
                            <LockOpen className="h-3.5 w-3.5 shrink-0 text-rose-400" aria-label="SSL invalid" />
                          ))}
                      </p>
                      <p className="truncate text-sm text-slate-500">{formatStatus(row)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-300">
                        {row.response_time_ms != null ? `${row.response_time_ms} ms` : '—'}
                      </p>
                      <p className="text-xs text-slate-500">{timeAgo(row.checked_at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <footer className="mt-12 flex flex-wrap items-center justify-center gap-2 text-center text-sm text-slate-500">
          <ShieldCheck className="h-4 w-4" />
          Checks run from a secure server, not your browser.
        </footer>
      </div>
    </div>
  );
}
