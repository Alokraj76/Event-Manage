import mongoose from 'mongoose';
import { Event } from '../models/Event.js';
import { Feedback } from '../models/Feedback.js';
import { Registration } from '../models/Registration.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  askFestivalAssistant,
  analyzeFestivalFeedback,
  createReplanWithAI,
  translateFestivalText,
} from '../utils/aiFeatureService.js';

const ALLOWED_LANGUAGES = [
  'Hindi', 'English', 'Bengali', 'Tamil', 'Telugu', 'Marathi',
  'Gujarati', 'Kannada', 'Malayalam', 'Punjabi', 'Urdu', 'Odia',
];

const toPublicEvent = (event) => ({
  id: String(event._id),
  title: event.title,
  date: event.date,
  startTime: event.startTime,
  endTime: event.endTime,
  venue: event.venue?.name || 'Venue to be announced',
  category: event.category?.name || 'General',
});

const overlaps = (a, b) => {
  const sameDate = new Date(a.date).toDateString() === new Date(b.date).toDateString();
  if (!sameDate) return false;
  const toMinutes = (value) => {
    const [hours, minutes] = String(value || '00:00').split(':').map(Number);
    return hours * 60 + minutes;
  };
  return toMinutes(a.startTime) < toMinutes(b.endTime) && toMinutes(b.startTime) < toMinutes(a.endTime);
};

const sanitizeHistory = (history) => {
  if (!Array.isArray(history)) return [];
  return history
    .filter((item) => ['user', 'assistant'].includes(item?.role) && typeof item?.content === 'string')
    .slice(-8)
    .map((item) => ({ role: item.role, content: item.content.trim().slice(0, 1000) }))
    .filter((item) => item.content);
};

export const chatWithFestivalAssistant = asyncHandler(async (req, res) => {
  const question = typeof req.body.question === 'string' ? req.body.question.trim() : '';
  if (!question) return res.status(400).json({ message: 'Please enter a question.' });
  if (question.length > 1200) return res.status(400).json({ message: 'Question must be 1,200 characters or fewer.' });

  const events = await Event.find({
    status: { $in: ['scheduled', 'published'] },
    date: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
  })
    .select('title description date startTime endTime status venue category')
    .populate('venue', 'name')
    .populate('category', 'name')
    .sort({ date: 1, startTime: 1 })
    .limit(40)
    .lean();

  const reply = await askFestivalAssistant({
    question,
    user: req.user,
    events,
    history: sanitizeHistory(req.body.history),
  });

  res.json({ reply });
});

export const getFestivalFeedbackInsights = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.eventId) {
    if (!mongoose.isValidObjectId(req.query.eventId)) {
      return res.status(400).json({ message: 'Invalid event ID.' });
    }
    filter.event = req.query.eventId;
  }

  const feedbackRows = await Feedback.find(filter)
    .select('event rating comment createdAt')
    .populate('event', 'title')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  const ratings = feedbackRows.map((item) => item.rating);
  const ratingSummary = {
    total: ratings.length,
    average: ratings.length ? Number((ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(2)) : 0,
    fiveStar: ratings.filter((rating) => rating === 5).length,
    oneOrTwoStar: ratings.filter((rating) => rating <= 2).length,
  };

  const analysis = await analyzeFestivalFeedback(feedbackRows);
  res.json({
    sampleSize: feedbackRows.length,
    ratingSummary,
    analysis,
    generatedAt: new Date().toISOString(),
    note: 'Analysis is based on up to 200 latest feedback entries. Reviewer identity is not sent to Gemini.',
  });
});

export const replanUserItinerary = asyncHandler(async (req, res) => {
  const cancelledEventId = req.body.cancelledEventId || null;
  if (cancelledEventId && !mongoose.isValidObjectId(cancelledEventId)) {
    return res.status(400).json({ message: 'Invalid cancelled event ID.' });
  }

  const user = await User.findById(req.user._id).select('name interests personalSchedule').lean();
  const [approvedRegistrations, savedEvents] = await Promise.all([
    Registration.find({ user: req.user._id, status: 'approved' })
      .populate({ path: 'event', populate: { path: 'venue', select: 'name' } })
      .lean(),
    Event.find({ _id: { $in: user?.personalSchedule || [] } })
      .populate('venue', 'name')
      .populate('category', 'name')
      .lean(),
  ]);

  const lockedMap = new Map();
  approvedRegistrations.forEach((registration) => {
    const event = registration.event;
    if (event && event.status !== 'cancelled' && String(event._id) !== String(cancelledEventId)) lockedMap.set(String(event._id), event);
  });
  savedEvents.forEach((event) => {
    if (event.status !== 'cancelled' && String(event._id) !== String(cancelledEventId)) lockedMap.set(String(event._id), event);
  });

  const lockedEvents = [...lockedMap.values()].filter((event) => new Date(event.date) >= new Date(new Date().setHours(0, 0, 0, 0)));
  const lockedPublic = lockedEvents.map(toPublicEvent);
  const excludedIds = [...lockedMap.keys(), ...(cancelledEventId ? [String(cancelledEventId)] : [])];

  const candidateEvents = await Event.find({
    status: 'published',
    date: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
    _id: { $nin: excludedIds },
  })
    .select('title date startTime endTime venue category')
    .populate('venue', 'name')
    .populate('category', 'name')
    .sort({ date: 1, startTime: 1 })
    .limit(80)
    .lean();

  // Server-side filtering is authoritative: AI cannot place an event over a locked event.
  const safeCandidates = candidateEvents.filter((candidate) =>
    !lockedEvents.some((locked) => overlaps(candidate, locked))
  );
  const candidatePayload = safeCandidates.slice(0, 40).map((event) => ({
    ...toPublicEvent(event),
    description: undefined,
  }));

  const aiResult = await createReplanWithAI({
    lockedEvents: lockedPublic,
    candidates: candidatePayload,
    userName: user?.name || 'Festival participant',
    interests: user?.interests || [],
  });

  const eventById = new Map(candidatePayload.map((event) => [event.id, event]));
  const chosenEvents = [];
  const occupiedEvents = [...lockedEvents];
  for (const id of [...new Set((aiResult.suggestedEventIds || []).map(String))]) {
    const candidate = safeCandidates.find((event) => String(event._id) === id);
    if (!candidate || !eventById.has(id)) continue;
    if (occupiedEvents.some((occupied) => overlaps(candidate, occupied))) continue;
    chosenEvents.push(eventById.get(id));
    occupiedEvents.push(candidate);
    if (chosenEvents.length === 8) break;
  }

  res.json({
    summary: aiResult.summary,
    lockedEvents: lockedPublic,
    suggestions: chosenEvents,
    warnings: Array.isArray(aiResult.warnings) ? aiResult.warnings : [],
    persisted: false,
    note: 'This is a proposal only. Your registrations and saved schedule have not been changed.',
  });
});

export const translateFestivalContent = asyncHandler(async (req, res) => {
  const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
  const targetLanguage = typeof req.body.targetLanguage === 'string' ? req.body.targetLanguage : '';
  const sourceLanguage = typeof req.body.sourceLanguage === 'string' ? req.body.sourceLanguage.slice(0, 40) : 'auto-detect';

  if (!text) return res.status(400).json({ message: 'Please enter text to translate.' });
  if (text.length > 6000) return res.status(400).json({ message: 'Text must be 6,000 characters or fewer.' });
  if (!ALLOWED_LANGUAGES.includes(targetLanguage)) {
    return res.status(400).json({ message: 'Please select a supported target language.' });
  }

  const translation = await translateFestivalText({ text, targetLanguage, sourceLanguage });
  res.json({ translation, targetLanguage });
});