import { useEffect, useState } from 'react';
import { conflictAPI } from '../../api/api';
import Badge from '../../components/Badge';
import Loading from '../../components/Loading';
import PageHeader from '../../components/admin/PageHeader';
import Alert from '../../components/admin/Alert';

export default function Conflicts() {
  const [conflicts, setConflicts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('open');
  const [msg, setMsg] = useState({ type: 'info', text: '' });
  const [aiResult, setAiResult] = useState(null);
  const [resolvingId, setResolvingId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = filter !== 'all' ? { status: filter } : {};
      const [conflictResponse, summaryResponse] = await Promise.all([
        conflictAPI.list(params),
        conflictAPI.summary(),
      ]);
      setConflicts(Array.isArray(conflictResponse.data) ? conflictResponse.data : []);
      setSummary(summaryResponse.data);
    } catch (error) {
      setMsg({
        type: 'error',
        text: error.response?.data?.message || 'Unable to load conflicts.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // load is intentionally refreshed when the selected status filter changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const detect = async () => {
    try {
      const { data } = await conflictAPI.detect();
      setMsg({ type: 'success', text: `Detected ${data.count} conflicts.` });
      await load();
    } catch (error) {
      setMsg({
        type: 'error',
        text: error.response?.data?.message || 'Conflict detection failed.',
      });
    }
  };

  const getAI = async (id) => {
    try {
      const { data } = await conflictAPI.aiSuggestion(id);
      setAiResult({ ...data, conflictId: id });
      setMsg({ type: 'success', text: 'AI suggestion generated.' });
      await load();
    } catch (error) {
      setMsg({
        type: 'error',
        text: error.response?.data?.message || 'Could not generate an AI suggestion.',
      });
    }
  };

  // This action applies a validated change to the event itself; it does not
  // merely change the Conflict document status.
  const autoResolve = async (conflict) => {
    if (resolvingId) return;

    setResolvingId(conflict._id);
    setMsg({ type: 'info', text: 'Finding and applying a safe automatic fix...' });

    try {
      const { data } = await conflictAPI.autoResolve(conflict._id);
      setMsg({
        type: 'success',
        text: data.changeSummary || data.message || 'Conflict resolved successfully.',
      });
      setAiResult(null);
      await load();
    } catch (error) {
      setMsg({
        type: 'error',
        text: error.response?.data?.message || 'Automatic resolution failed. No change was applied.',
      });
    } finally {
      setResolvingId(null);
    }
  };

  const ignore = async (conflict) => {
    try {
      await conflictAPI.resolve(conflict._id, {
        action: 'ignore',
        resolution: 'Ignored by admin.',
      });
      setMsg({ type: 'success', text: 'Conflict ignored.' });
      await load();
    } catch (error) {
      setMsg({
        type: 'error',
        text: error.response?.data?.message || 'Could not ignore this conflict.',
      });
    }
  };

  const stats = summary
    ? Object.entries(summary).map(([key, value]) => ({ label: key, value }))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Conflict Resolution"
        subtitle="Get AI suggestions and automatically apply validated scheduling fixes"
        breadcrumb="AI & Scheduling"
        stats={stats}
        actions={
          <button type="button" onClick={detect} className="btn-primary">
            Detect Conflicts
          </button>
        }
      />

      <Alert
        type={msg.type}
        message={msg.text}
        onClose={() => setMsg({ type: 'info', text: '' })}
      />

      <div className="rounded-xl border border-brand-500/20 bg-brand-500/5 p-4 text-sm text-slate-300">
        Click <strong>Auto Resolve</strong> to let the system select and apply an available
        time, venue, staff member or resource. The backend checks the full schedule first.
        If no safe option exists, it will leave the event unchanged.
      </div>

      <div className="flex flex-wrap gap-2">
        {['open', 'resolved', 'ignored', 'accepted', 'all'].map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={`rounded-lg px-4 py-2 text-sm capitalize ${
              filter === item ? 'bg-brand-600 text-white' : 'bg-slate-800 text-slate-400'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {loading ? (
        <Loading />
      ) : (
        <div className="space-y-4">
          {conflicts.map((conflict) => (
            <div key={conflict._id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap gap-2">
                    <Badge type={conflict.type}>{conflict.type}</Badge>
                    <Badge type={conflict.severity}>{conflict.severity}</Badge>
                    <Badge type={conflict.status}>{conflict.status}</Badge>
                  </div>

                  <p className="mt-3 text-slate-200">{conflict.description}</p>

                  {conflict.events?.length > 0 && (
                    <p className="mt-2 text-xs text-slate-500">
                      Events: {conflict.events.map((event) => event.title || event).join(', ')}
                    </p>
                  )}

                  {conflict.aiSuggestion && (
                    <p className="mt-3 rounded-lg bg-brand-500/10 p-3 text-sm text-brand-300">
                      AI suggestion: {conflict.aiSuggestion}
                    </p>
                  )}

                  {conflict.resolution && conflict.status !== 'open' && (
                    <p className="mt-2 text-sm text-emerald-400">
                      Resolution: {conflict.resolution}
                    </p>
                  )}
                </div>

                {conflict.status === 'open' && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => getAI(conflict._id)}
                      disabled={Boolean(resolvingId)}
                      className="btn-secondary text-xs"
                    >
                      AI Suggest
                    </button>

                    <button
                      type="button"
                      onClick={() => autoResolve(conflict)}
                      disabled={Boolean(resolvingId)}
                      className="btn-primary text-xs disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {resolvingId === conflict._id ? 'Resolving...' : 'Auto Resolve'}
                    </button>

                    <button
                      type="button"
                      onClick={() => ignore(conflict)}
                      disabled={Boolean(resolvingId)}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      Ignore
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {!conflicts.length && (
            <p className="py-12 text-center text-slate-500">
              No conflicts in this category.
            </p>
          )}
        </div>
      )}

      {aiResult && (
        <div className="card border-brand-500/30">
          <h3 className="font-semibold text-white">AI Resolution Suggestion</h3>
          <p className="mt-2 text-slate-300">{aiResult.suggestion}</p>
          <ul className="mt-3 list-inside list-disc text-sm text-slate-400">
            {aiResult.steps?.map((step, index) => <li key={index}>{step}</li>)}
          </ul>
          <button
            type="button"
            onClick={() => setAiResult(null)}
            className="mt-4 text-sm text-slate-500"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
