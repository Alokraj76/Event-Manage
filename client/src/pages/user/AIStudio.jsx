import { useMemo, useState } from 'react';
import { aiFeaturesAPI } from '../../api/api';

const LANGUAGES = [
  'Hindi', 'English', 'Bengali', 'Tamil', 'Telugu', 'Marathi',
  'Gujarati', 'Kannada', 'Malayalam', 'Punjabi', 'Urdu', 'Odia',
];

const formatEventDate = (date) => {
  if (!date) return 'Date to be announced';
  return new Date(date).toLocaleDateString(undefined, {
    day: 'numeric', month: 'short', year: 'numeric',
  });
};

export default function AIStudio() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hello! I am your Metro Nexus Festival Assistant. Ask me about published events, timings, venues or your festival experience.',
    },
  ]);
  const [question, setQuestion] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');

  const [replan, setReplan] = useState(null);
  const [replanLoading, setReplanLoading] = useState(false);
  const [replanError, setReplanError] = useState('');

  const [sourceText, setSourceText] = useState('');
  const [targetLanguage, setTargetLanguage] = useState('Hindi');
  const [translation, setTranslation] = useState('');
  const [translateLoading, setTranslateLoading] = useState(false);
  const [translateError, setTranslateError] = useState('');

  const history = useMemo(() => messages.slice(-8), [messages]);

  const sendMessage = async (event) => {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || chatLoading) return;

    setChatError('');
    setQuestion('');
    setMessages((current) => [...current, { role: 'user', content: trimmed }]);
    setChatLoading(true);

    try {
      const { data } = await aiFeaturesAPI.assistantChat({
        question: trimmed,
        history,
      });
      setMessages((current) => [...current, { role: 'assistant', content: data.reply }]);
    } catch (error) {
      setChatError(error.response?.data?.message || 'Assistant is unavailable. Please try again.');
    } finally {
      setChatLoading(false);
    }
  };

  const buildReplan = async () => {
    setReplanLoading(true);
    setReplanError('');
    setReplan(null);
    try {
      const { data } = await aiFeaturesAPI.replan();
      setReplan(data);
    } catch (error) {
      setReplanError(error.response?.data?.message || 'Could not create a new itinerary. Please try again.');
    } finally {
      setReplanLoading(false);
    }
  };

  const translateText = async (event) => {
    event.preventDefault();
    if (!sourceText.trim() || translateLoading) return;

    setTranslateLoading(true);
    setTranslateError('');
    setTranslation('');
    try {
      const { data } = await aiFeaturesAPI.translate({
        text: sourceText.trim(),
        targetLanguage,
        sourceLanguage: 'auto-detect',
      });
      setTranslation(data.translation);
    } catch (error) {
      setTranslateError(error.response?.data?.message || 'Translation failed. Please try again.');
    } finally {
      setTranslateLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-400">Metro Nexus Intelligence</p>
        <h2 className="mt-2 text-2xl font-bold text-white">AI Studio</h2>
        <p className="mt-1 text-sm text-slate-400">Your festival assistant, personal itinerary helper and multilingual guide.</p>
      </div>

      <section className="card space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-white">🤖 Festival Assistant</h3>
            <p className="mt-1 text-xs text-slate-500">Answers are grounded in Metro Nexus event information.</p>
          </div>
          <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300">AI enabled</span>
        </div>

        <div className="max-h-96 space-y-3 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/60 p-3">
          {messages.map((message, index) => (
            <div key={`${message.role}-${index}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[90%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm ${
                message.role === 'user'
                  ? 'bg-brand-600 text-white'
                  : 'border border-slate-700 bg-slate-900 text-slate-200'
              }`}>
                {message.content}
              </div>
            </div>
          ))}
          {chatLoading && <p className="text-xs text-brand-300">Metro AI is thinking...</p>}
        </div>

        {chatError && <p className="text-sm text-red-400">{chatError}</p>}
        <form onSubmit={sendMessage} className="flex flex-col gap-2 sm:flex-row">
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={1200}
            placeholder="Ask: Which events are happening this weekend?"
            className="input-field min-w-0 flex-1"
          />
          <button type="submit" disabled={chatLoading || !question.trim()} className="btn-primary disabled:opacity-50">
            {chatLoading ? 'Sending...' : 'Send message'}
          </button>
        </form>
      </section>

      <section className="card space-y-4">
        <div>
          <h3 className="font-semibold text-white">🗓️ Smart Itinerary Replanner</h3>
          <p className="mt-1 text-sm text-slate-400">Builds a fresh proposal around your approved registrations and saved events. It will not modify your bookings.</p>
        </div>
        <button type="button" onClick={buildReplan} disabled={replanLoading} className="btn-primary disabled:opacity-50">
          {replanLoading ? 'Creating your plan...' : 'Generate my smart itinerary'}
        </button>
        {replanError && <p className="text-sm text-red-400">{replanError}</p>}
        {replan && (
          <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <div>
              <p className="font-medium text-white">AI Summary</p>
              <p className="mt-1 text-sm text-slate-300">{replan.summary}</p>
            </div>
            {replan.lockedEvents?.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-semibold text-slate-200">Your fixed events</p>
                <div className="space-y-2">
                  {replan.lockedEvents.map((item) => (
                    <div key={item.id} className="rounded-lg border border-slate-800 p-3 text-sm">
                      <p className="font-medium text-white">{item.title}</p>
                      <p className="mt-1 text-xs text-slate-400">{formatEventDate(item.date)} · {item.startTime}–{item.endTime} · {item.venue}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-200">Suggested events</p>
              {replan.suggestions?.length ? (
                <div className="space-y-2">
                  {replan.suggestions.map((item) => (
                    <div key={item.id} className="rounded-lg border border-brand-500/20 bg-brand-500/5 p-3 text-sm">
                      <p className="font-medium text-white">{item.title}</p>
                      <p className="mt-1 text-xs text-slate-400">{formatEventDate(item.date)} · {item.startTime}–{item.endTime} · {item.venue}</p>
                      <p className="mt-1 text-xs text-slate-500">{item.category}</p>
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-slate-400">No alternative events were suggested for your current schedule.</p>}
            </div>
            {replan.warnings?.length > 0 && (
              <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
                <p className="mb-1 text-sm font-semibold text-amber-300">Notes</p>
                {replan.warnings.map((warning, index) => <p key={index} className="text-xs text-amber-200/80">• {warning}</p>)}
              </div>
            )}
            <p className="text-xs text-slate-500">{replan.note}</p>
          </div>
        )}
      </section>

      <section className="card space-y-4">
        <div>
          <h3 className="font-semibold text-white">🌐 Multilingual Festival Guide</h3>
          <p className="mt-1 text-sm text-slate-400">Translate event announcements, instructions and festival information.</p>
        </div>
        <form onSubmit={translateText} className="space-y-3">
          <textarea
            value={sourceText}
            onChange={(event) => setSourceText(event.target.value)}
            rows={5}
            maxLength={6000}
            placeholder="Paste festival announcement or event information..."
            className="input-field w-full resize-y"
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <select value={targetLanguage} onChange={(event) => setTargetLanguage(event.target.value)} className="input-field flex-1">
              {LANGUAGES.map((language) => <option key={language} value={language}>{language}</option>)}
            </select>
            <button type="submit" disabled={translateLoading || !sourceText.trim()} className="btn-primary disabled:opacity-50">
              {translateLoading ? 'Translating...' : `Translate to ${targetLanguage}`}
            </button>
          </div>
        </form>
        {translateError && <p className="text-sm text-red-400">{translateError}</p>}
        {translation && (
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-white">Translation · {targetLanguage}</p>
              <button type="button" onClick={() => navigator.clipboard?.writeText(translation)} className="text-xs text-brand-300 hover:text-brand-200">Copy translation</button>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-6 text-slate-300">{translation}</p>
          </div>
        )}
      </section>
    </div>
  );
}