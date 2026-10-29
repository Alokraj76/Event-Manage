import { GoogleGenAI } from '@google/genai';
import { Settings } from '../models/Settings.js';

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.6-flash';

const getClient = async () => {
  const settings = await Settings.findOne();
  const apiKey = settings?.geminiApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.includes('your_gemini')) return null;
  return new GoogleGenAI({ apiKey });
};

const generateJSON = async (client, prompt, schema) => {
  const response = await client.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: schema,
    },
  });

  if (!response?.text) {
    throw new Error('Gemini returned an empty response.');
  }

  try {
    return JSON.parse(response.text);
  } catch (error) {
    throw new Error(`Gemini returned invalid JSON: ${error.message}`);
  }
};

const scheduleSchema = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    suggestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          eventId: { type: 'string' },
          order: { type: 'integer' },
          recommendation: { type: 'string' },
        },
        required: ['eventId', 'order', 'recommendation'],
      },
    },
    optimizedOrder: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: ['summary', 'suggestions', 'optimizedOrder'],
};

const recommendationsSchema = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    recommendations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          eventId: { type: 'string' },
          title: { type: 'string' },
          reason: { type: 'string' },
          score: { type: 'number' },
        },
        required: ['eventId', 'title', 'reason', 'score'],
      },
    },
  },
  required: ['summary', 'recommendations'],
};

const conflictSchema = {
  type: 'object',
  properties: {
    suggestion: { type: 'string' },
    steps: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: ['suggestion', 'steps'],
};

const personalPlanSchema = {
  type: 'object',
  properties: {
    plan: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          time: { type: 'string' },
          event: { type: 'string' },
          venue: { type: 'string' },
        },
        required: ['time', 'event', 'venue'],
      },
    },
    warnings: {
      type: 'array',
      items: { type: 'string' },
    },
    summary: { type: 'string' },
  },
  required: ['plan', 'warnings', 'summary'],
};

export const generateAISchedule = async (payload) => {
  const client = await getClient();
  const { events, venues, resources, settings } = payload;

  if (!client) {
    const sorted = [...events].sort((a, b) => (b.priority || 5) - (a.priority || 5));
    return {
      summary: 'Rule-based schedule generated (Gemini key not configured). Events ordered by priority with conflict-aware suggestions.',
      suggestions: sorted.map((e, i) => ({
        eventId: e._id,
        order: i + 1,
        recommendation: `Keep "${e.title}" at ${e.startTime}-${e.endTime} in ${e.venue?.name || 'TBD'}`,
      })),
      optimizedOrder: sorted.map((e) => e._id),
    };
  }

  const prompt = `You are a festival scheduling AI. Analyze these events and suggest an optimized schedule while respecting event timing, venue capacity, resources, audience size, priority, and festival scheduling rules.
Festival: ${settings?.festivalName || 'Festival'}
Scheduling rules: ${JSON.stringify(settings?.schedulingRules || {})}
Events: ${JSON.stringify(events.map((e) => ({ id: String(e._id), title: e.title, date: e.date, start: e.startTime, end: e.endTime, venue: e.venue?.name, priority: e.priority, audience: e.expectedAudience })))}
Venues: ${JSON.stringify(venues.map((v) => ({ id: String(v._id), name: v.name, capacity: v.capacity })))}
Resources: ${JSON.stringify(resources.map((r) => ({ id: String(r._id), name: r.name, available: r.available })))}
Return a practical recommendation. Keep event IDs exactly as supplied and return only the requested JSON structure.`;

  return generateJSON(client, prompt, scheduleSchema);
};

export const generateAIRecommendations = async (user, events) => {
  const client = await getClient();
  const interests = user.interests || [];

  if (!client) {
    const scored = events
      .map((e) => ({
        event: e,
        score:
          (interests.includes(e.category?.name) ? 10 : 0) +
          (e.isFeatured ? 5 : 0) +
          (e.priority || 5),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    return {
      summary: 'Personalized recommendations based on your interests and featured events.',
      recommendations: scored.map(({ event, score }) => ({
        eventId: event._id,
        title: event.title,
        reason: interests.includes(event.category?.name)
          ? `Matches your interest in ${event.category?.name}`
          : event.isFeatured
            ? 'Featured event'
            : 'Popular upcoming event',
        score,
      })),
    };
  }

  const prompt = `Recommend festival events for a user. Rank only from the supplied event list.
User interests: ${interests.join(', ') || 'general'}
Available events: ${JSON.stringify(events.map((e) => ({ id: String(e._id), title: e.title, category: e.category?.name, date: e.date, featured: e.isFeatured, priority: e.priority })))}
Return the most relevant events first. Keep event IDs and titles exactly as supplied.`;

  return generateJSON(client, prompt, recommendationsSchema);
};

export const resolveConflictWithAI = async (conflict, events) => {
  const client = await getClient();
  if (!client) {
    return {
      suggestion: conflict.aiSuggestion || 'Review event timings and reassign venue or resources manually.',
      steps: ['Identify overlapping events', 'Check alternative venues', 'Adjust start/end times'],
    };
  }

  const prompt = `Resolve this festival scheduling conflict. Suggest a practical solution that does not invent unavailable venues or resources.
Conflict: ${JSON.stringify({ type: conflict.type, description: conflict.description })}
Related events: ${JSON.stringify(events.map((e) => ({ id: String(e._id), title: e.title, date: e.date, time: `${e.startTime}-${e.endTime}`, venue: e.venue?.name })))}
Return a concise suggestion and actionable steps.`;

  return generateJSON(client, prompt, conflictSchema);
};

export const generatePersonalPlan = async (user, registeredEvents, allEvents) => {
  const client = await getClient();
  if (!client) {
    return {
      plan: registeredEvents.map((e) => ({
        time: `${e.startTime} - ${e.endTime}`,
        event: e.title,
        venue: e.venue?.name || 'TBD',
      })),
      warnings: [],
      summary: 'Your personal festival plan based on registered events.',
    };
  }

  const prompt = `Create a personal festival plan. Prioritize the user's approved registered events and identify any timing overlaps. You may suggest other events only when they fit around the registered events.
User: ${user.name}, interests: ${(user.interests || []).join(', ')}
Registered: ${JSON.stringify(registeredEvents.map((e) => ({ id: String(e._id), title: e.title, date: e.date, start: e.startTime, end: e.endTime, venue: e.venue?.name })))}
Other events: ${JSON.stringify(allEvents.slice(0, 10).map((e) => ({ id: String(e._id), title: e.title, category: e.category?.name, date: e.date, start: e.startTime, end: e.endTime, venue: e.venue?.name })))}
Return a clear plan, warnings for overlaps, and a short summary.`;

  return generateJSON(client, prompt, personalPlanSchema);
};
