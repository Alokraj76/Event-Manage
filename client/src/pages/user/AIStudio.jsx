
import { useState } from 'react';
import { aiFeatureAPI } from '../../api/api';
import PageHeader from '../../components/user/PageHeader';
import Alert from '../../components/user/Alert';

const tabs = [
  { id: 'assistant', label: 'Festival Assistant', icon: '✦' },
  { id: 'replanner', label: 'Smart Replanner', icon: '↻' },
  { id: 'translate', label: 'Language Studio', icon: '文' },
];

export default function AIStudio() {
  const [tab, setTab] = useState('assistant');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [plan, setPlan] = useState(null);
  const [cancelledEventId, setCancelledEventId] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [targetLanguage, setTargetLanguage] = useState('Hindi');
  const [translation, setTranslation] = useState('');

  const ask = async (e) => {
    e.preventDefault();

    const prompt = question.trim();
    if (!prompt || busy) return;

    setError('');
    setBusy(true);
    setMessages((old) => [
      ...old,
      { role: 'user', text: prompt },
    ]);
    setQuestion('');

    try {
      const { data } = await aiFeatureAPI.chat(prompt);

      setMessages((old) => [
        ...old,
        { role: 'assistant', text: data.reply },
      ]);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Assistant is unavailable. Please try again.'
      );

      setMessages((old) => old.slice(0, -1));
      setQuestion(prompt);
    } finally {
      setBusy(false);
    }
  };

  const replan = async () => {
    setError('');
    setBusy(true);
    setPlan(null);

    try {
      const { data } = await aiFeatureAPI.replan(
        cancelledEventId || undefined
      );

      setPlan(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not generate a revised plan.'
      );
    } finally {
      setBusy(false);
    }
  };

  const translate = async (e) => {
    e.preventDefault();

    setError('');
    setBusy(true);
    setTranslation('');

    try {
      const { data } = await aiFeatureAPI.translate({
        text: sourceText,
        targetLanguage,
      });

      setTranslation(data.translation);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Translation failed.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orbit AI Studio"
        subtitle="Your intelligent event companion"
        breadcrumb="AI Studio"
      />

      <Alert
        type="error"
        message={error}
        onClose={() => setError('')}
      />

      {/* AI Studio Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setError('');
            }}
            className={`rounded-xl px-4 py-2.5 text-sm font-medium transition ${
              tab === item.id
                ? 'bg-brand-600 text-white shadow-lg'
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {item.icon}
            <span className="ml-2">{item.label}</span>
          </button>
        ))}
      </div>

      {/* Festival Assistant */}
      {tab === 'assistant' && (
        <section className="card space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Ask Orbit
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Ask about upcoming events, timings, venues and event navigation.
              Answers use current published event data.
            </p>
          </div>

          <div className="min-h-64 max-h-[440px] space-y-3 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            {!messages.length && (
              <div className="py-12 text-center">
                <div className="text-4xl">✦</div>
                <p className="mt-3 text-sm text-slate-400">
                  Try: "Show me upcoming technical events"
                </p>
              </div>
            )}

            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${
                  m.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm ${
                    m.role === 'user'
                      ? 'bg-brand-600 text-white'
                      : 'border border-slate-700 bg-slate-800 text-slate-200'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}

            {busy && (
              <p className="text-sm text-brand-300">
                Orbit AI is thinking…
              </p>
            )}
          </div>

          <form
            onSubmit={ask}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              className="input-field flex-1"
              maxLength={1200}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about events..."
            />

            <button
              type="submit"
              className="btn-primary"
              disabled={busy || !question.trim()}
            >
              {busy ? 'Thinking…' : 'Send message'}
            </button>
          </form>

          <p className="text-xs text-slate-500">
            AI can make mistakes. Confirm critical event details with the organizer.
          </p>
        </section>
      )}

      {/* Smart Replanner */}
      {tab === 'replanner' && (
        <section className="card space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Smart Itinerary Replanner
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Generate a fresh proposal around your approved registrations
              and saved events.
            </p>
          </div>

          <label className="block text-sm text-slate-300">
            Cancelled event ID (optional)
          </label>

          <input
            className="input-field"
            value={cancelledEventId}
            onChange={(e) => setCancelledEventId(e.target.value)}
            placeholder="Paste event ID if an event was cancelled"
          />

          <button
            type="button"
            className="btn-primary"
            onClick={replan}
            disabled={busy}
          >
            {busy ? 'Building your plan…' : 'Generate revised itinerary'}
          </button>

          {plan && (
            <div className="space-y-4 border-t border-slate-800 pt-4">
              <div>
                <h3 className="font-semibold text-white">
                  Your proposed plan
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  {plan.summary}
                </p>
              </div>

              {(plan.suggestions || []).length ? (
                <div className="space-y-3">
                  {plan.suggestions.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
                    >
                      <h4 className="font-medium text-white">
                        {item.title}
                      </h4>

                      <p className="mt-2 text-sm text-slate-400">
                        {item.date} · {item.startTime}–{item.endTime} · {item.venue}
                      </p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">
                  No suitable events were returned for this plan.
                </p>
              )}

              {(plan.lockedEvents || []).length > 0 && (
                <div>
                  <h4 className="mb-2 font-medium text-white">
                    Your existing commitments
                  </h4>

                  {plan.lockedEvents.map((item) => (
                    <div
                      key={item.id}
                      className="mb-2 rounded-xl border border-slate-800 bg-slate-900/50 p-3"
                    >
                      <p className="text-sm font-medium text-white">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {item.date} · {item.startTime}–{item.endTime}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {(plan.warnings || []).length > 0 && (
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                  <h4 className="font-medium text-amber-300">
                    Things to check
                  </h4>

                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-300">
                    {plan.warnings.map((warning, i) => (
                      <li key={i}>{warning}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-xs text-slate-500">
                This is a proposal only. Your registrations and saved schedule
                have not been changed.
              </p>
            </div>
          )}
        </section>
      )}

      {/* Language Studio */}
      {tab === 'translate' && (
        <section className="card space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Multilingual Event Guide
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Translate event information and announcements into your
              preferred language.
            </p>
          </div>

          <form onSubmit={translate} className="space-y-3">
            <label className="block text-sm text-slate-300">
              Text to translate
            </label>

            <textarea
              className="input-field min-h-36"
              maxLength={6000}
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder="Paste event details or an announcement..."
            />

            <label className="block text-sm text-slate-300">
              Translate into
            </label>

            <select
              className="input-field"
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
            >
              {[
                'Hindi',
                'English',
                'Bengali',
                'Tamil',
                'Telugu',
                'Marathi',
                'Gujarati',
                'Kannada',
                'Malayalam',
                'Punjabi',
                'Urdu',
                'Odia',
              ].map((language) => (
                <option key={language} value={language}>
                  {language}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="btn-primary"
              disabled={busy || !sourceText.trim()}
            >
              {busy ? 'Translating…' : 'Translate text'}
            </button>
          </form>

          {translation && (
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-semibold text-emerald-300">
                  Translation
                </h3>

                <button
                  type="button"
                  className="text-xs text-brand-300"
                  onClick={() =>
                    navigator.clipboard?.writeText(translation)
                  }
                >
                  Copy
                </button>
              </div>

              <p className="whitespace-pre-wrap text-sm leading-7 text-slate-200">
                {translation}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
