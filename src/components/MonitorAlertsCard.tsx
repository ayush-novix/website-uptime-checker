import { useState } from 'react';
import { Bell, CheckCircle2, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export function MonitorAlertsCard() {
  const [url, setUrl] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);

    try {
      const normalizedUrl = url.trim().startsWith('http') ? url.trim() : `https://${url.trim()}`;
      const cleanEmail = email.trim().toLowerCase();

      // Free limit check: max 2 websites per email
      const { count, error: countError } = await supabase
        .from('monitored_sites')
        .select('*', { count: 'exact', head: true })
        .eq('email', cleanEmail);

      if (countError) throw countError;
      if ((count ?? 0) >= 2) {
        setMessage({
          type: 'error',
          text: 'Free users can monitor up to 2 websites per email address.',
        });
        return;
      }

      const { error } = await supabase.from('monitored_sites').insert([
        { url: normalizedUrl, email: cleanEmail, status: 'UP' },
      ]);

      if (error) throw error;

      setMessage({
        type: 'success',
        text: `Alert set up! We will email ${cleanEmail} if ${normalizedUrl} goes DOWN.`,
      });
      setUrl('');
      setEmail('');
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Something went wrong. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 mt-6">
      <div className="flex items-center gap-2 mb-2">
        <Bell className="w-5 h-5 text-emerald-400" />
        <h2 className="text-lg font-semibold text-white">Monitor & Get Alerts</h2>
      </div>
      <p className="text-sm text-slate-400 mb-4">
        Get an automatic email alert whenever your website goes down.
      </p>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          required
          placeholder="https://example.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
        />
        <input
          type="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold transition"
        >
          {loading ? 'Setting up alert...' : 'Start Monitoring'}
        </button>
      </form>

      <p className="text-xs text-slate-500 mt-3">
        Note: Free users can monitor up to 2 websites.
      </p>

      {message && (
        <div
          className={`mt-4 flex items-center gap-2 text-sm px-3 py-2 rounded-lg border ${
            message.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/10 border-red-500/30 text-red-300'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}
    </div>
  );
}