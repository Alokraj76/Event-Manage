
import { useCallback, useEffect, useState } from 'react';
import { aiFeaturesAPI } from '../../api/api';

export default function FeedbackInsights() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadInsights = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const { data } = await aiFeaturesAPI.feedbackInsights();
      setResult(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not load AI feedback insights.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

  const analysis = result?.analysis;

  const themes = Array.isArray(analysis?.themes)
    ? analysis.themes
    : [];

  const actions = Array.isArray(analysis?.actions)
    ? analysis.actions
    : [];

  const positiveHighlights = themes.filter(
    (item) => item.sentiment?.toLowerCase() === 'positive'
  );

  const improvementAreas = themes.filter(
    (item) => item.sentiment?.toLowerCase() === 'negative'
  );

  const sentiment = analysis?.sentiment || {
    positive: 0,
    neutral: 0,
    negative: 0,
  };

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-400">
            Admin Intelligence
          </p>

          <h2 className="mt-2 text-2xl font-bold text-white">
            AI Feedback Intelligence
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Understand participant sentiment and turn feedback into operational actions.
          </p>
        </div>

        <button
          type="button"
          onClick={loadInsights}
          disabled={loading}
          className="btn-secondary disabled:opacity-50"
        >
          {loading ? 'Analysing...' : 'Refresh analysis'}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="card text-sm text-slate-400">
          Gemini is analysing the latest feedback...
        </div>
      )}

      {/* Results */}
      {!loading && result && (
        <>
          {/* Rating Statistics */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: 'Feedback analysed',
                value: result.ratingSummary?.total ?? result.sampleSize ?? 0,
              },
              {
                label: 'Average rating',
                value: `${result.ratingSummary?.average ?? 0}/5`,
              },
              {
                label: '5-star reviews',
                value: result.ratingSummary?.fiveStar ?? 0,
              },
              {
                label: '1–2 star reviews',
                value: result.ratingSummary?.oneOrTwoStar ?? 0,
              },
            ].map((card) => (
              <div key={card.label} className="card">
                <p className="text-sm text-slate-400">
                  {card.label}
                </p>

                <p className="mt-2 text-2xl font-bold text-white">
                  {card.value}
                </p>
              </div>
            ))}
          </div>

          {/* Sentiment Overview */}
          <section className="card">
            <h3 className="font-semibold text-white">
              Participant sentiment
            </h3>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                {
                  label: 'Positive',
                  value: sentiment.positive,
                  color: 'text-emerald-300',
                },
                {
                  label: 'Neutral',
                  value: sentiment.neutral,
                  color: 'text-slate-300',
                },
                {
                  label: 'Negative',
                  value: sentiment.negative,
                  color: 'text-red-300',
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-800 bg-slate-950/40 p-4"
                >
                  <p className="text-sm text-slate-400">
                    {item.label}
                  </p>

                  <p className={`mt-2 text-2xl font-bold ${item.color}`}>
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Executive Summary */}
          <section className="card border border-emerald-500/20">
            <h3 className="font-semibold text-white">
              Executive summary
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-300">
              {analysis?.summary || 'No overview available.'}
            </p>

            <p className="mt-3 text-xs text-slate-500">
              Sample size: {result.sampleSize ?? 0}. {result.note}
            </p>
          </section>

          {/* Positive and Negative Themes */}
          <div className="grid gap-4 xl:grid-cols-2">

            <section className="card">
              <h3 className="font-semibold text-white">
                ✅ Positive highlights
              </h3>

              {positiveHighlights.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {positiveHighlights.map((item, index) => (
                    <li
                      key={index}
                      className="rounded-lg bg-emerald-500/5 p-3 text-sm text-emerald-200"
                    >
                      <p className="font-medium">
                        {item.name}
                      </p>

                      <p className="mt-1 text-xs text-emerald-300/70">
                        {item.evidence}
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        Mentions: {item.mentions}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  No positive highlights reported.
                </p>
              )}
            </section>

            <section className="card">
              <h3 className="font-semibold text-white">
                🔧 Improvement areas
              </h3>

              {improvementAreas.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {improvementAreas.map((item, index) => (
                    <li
                      key={index}
                      className="rounded-lg bg-amber-500/5 p-3 text-sm text-amber-200"
                    >
                      <p className="font-medium">
                        {item.name}
                      </p>

                      <p className="mt-1 text-xs text-amber-300/70">
                        {item.evidence}
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        Mentions: {item.mentions}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  No improvement areas reported.
                </p>
              )}
            </section>
          </div>

          {/* Feedback Themes */}
          <section className="card">
            <h3 className="font-semibold text-white">
              Feedback themes
            </h3>

            {themes.length > 0 ? (
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {themes.map((item, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-slate-800 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium text-white">
                        {item.name}
                      </p>

                      <span className="rounded-full bg-slate-800 px-2 py-1 text-xs capitalize text-slate-300">
                        {item.sentiment}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-slate-400">
                      {item.evidence}
                    </p>

                    <p className="mt-2 text-xs text-slate-500">
                      Mentions: {item.mentions}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                No recurring themes found.
              </p>
            )}
          </section>

          {/* Recommended Actions */}
          <section className="card">
            <h3 className="font-semibold text-white">
              Recommended admin actions
            </h3>

            {actions.length > 0 ? (
              <div className="mt-3 space-y-3">
                {actions.map((item, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-slate-800 p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          item.priority === 'high'
                            ? 'bg-red-500/10 text-red-300'
                            : item.priority === 'medium'
                              ? 'bg-amber-500/10 text-amber-300'
                              : 'bg-emerald-500/10 text-emerald-300'
                        }`}
                      >
                        {item.priority} priority
                      </span>

                      <p className="font-medium text-white">
                        {item.action}
                      </p>
                    </div>

                    <p className="mt-2 text-sm text-slate-400">
                      {item.reason}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                No recommended actions available.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
