import { Conflict } from '../models/Conflict.js';
import { Event } from '../models/Event.js';
import { Venue } from '../models/Venue.js';
import { Resource } from '../models/Resource.js';
import { Staff } from '../models/Staff.js';
import { detectAllConflicts } from '../utils/conflictDetector.js';
import { createAutoResolutionPlan } from '../utils/autoConflictResolver.js';
import { resolveConflictWithAI } from '../utils/aiService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const eventPopulate = ['venue', 'resources.resource', 'staff'];

const conflictIdentity = (item) =>
  `${item.type}:${(item.events || []).map((id) => String(id?._id ?? id)).sort().join(':')}`;

export const getConflicts = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.type) filter.type = req.query.type;

  const conflicts = await Conflict.find(filter)
    .populate('events', 'title date startTime endTime priority')
    .populate('venue resource staff')
    .sort({ createdAt: -1 });

  res.json(conflicts);
});

export const detectConflicts = asyncHandler(async (req, res) => {
  const events = await Event.find({ status: { $ne: 'cancelled' } })
    .populate(eventPopulate);

  const detected = detectAllConflicts(events);
  await Conflict.deleteMany({ status: 'open' });

  const saved = await Conflict.insertMany(
    detected.map((item) => ({ ...item, status: 'open' }))
  );

  res.json({ count: saved.length, conflicts: saved });
});

// Manual status update only. This does not modify event scheduling data.
export const resolveConflict = asyncHandler(async (req, res) => {
  const conflict = await Conflict.findById(req.params.id);
  if (!conflict) return res.status(404).json({ message: 'Conflict not found.' });

  conflict.status = req.body.action === 'ignore'
    ? 'ignored'
    : req.body.action === 'accept'
      ? 'accepted'
      : 'resolved';
  conflict.resolution = req.body.resolution || conflict.aiSuggestion;
  conflict.resolvedBy = req.user._id;
  conflict.resolvedAt = new Date();

  await conflict.save();
  res.json(conflict);
});

// One-click automatic fix. The candidate is validated against the live event,
// venue, staff and resource data before anything is saved.
export const autoResolveConflict = asyncHandler(async (req, res) => {
  const conflict = await Conflict.findById(req.params.id);
  if (!conflict) return res.status(404).json({ message: 'Conflict not found.' });
  if (conflict.status !== 'open') {
    return res.status(409).json({ message: 'This conflict is no longer open.' });
  }

  const [events, venues, resources, staff] = await Promise.all([
    Event.find({ status: { $ne: 'cancelled' } }).populate(eventPopulate),
    Venue.find({ isAvailable: true, isBlocked: { $ne: true } }),
    Resource.find({ isAvailable: true }),
    Staff.find({ isAvailable: true }),
  ]);

  const plan = createAutoResolutionPlan({
    conflict,
    events,
    venues,
    resources,
    staff,
  });

  if (plan.error) {
    return res.status(422).json({ message: plan.error });
  }

  // The conflict may have been fixed by another admin since it was detected.
  if (plan.alreadyResolved) {
    conflict.status = 'resolved';
    conflict.resolution = 'No active conflict remained when automatic resolution was requested.';
    conflict.resolvedBy = req.user._id;
    conflict.resolvedAt = new Date();
    await conflict.save();
    return res.json({
      message: 'The conflict was already fixed. It has been marked as resolved.',
      conflict,
      changed: false,
    });
  }

  const originalEvent = events.find((event) => String(event._id) === plan.eventId);
  if (!originalEvent) {
    return res.status(404).json({ message: 'The event to update could not be found.' });
  }

  // Optimistic concurrency check prevents overwriting a simultaneous admin edit.
  const updatedEvent = await Event.findOneAndUpdate(
    { _id: originalEvent._id, __v: originalEvent.__v ?? 0 },
    { $set: plan.update, $inc: { __v: 1 } },
    { new: true, runValidators: true }
  );

  if (!updatedEvent) {
    return res.status(409).json({
      message: 'This event was changed by another admin. Refresh conflicts and try again.',
    });
  }

  // Re-check against fresh database state before marking the conflict resolved.
  const freshEvents = await Event.find({ status: { $ne: 'cancelled' } })
    .populate(eventPopulate);
  const freshConflicts = detectAllConflicts(freshEvents);
  const targetKey = conflictIdentity(conflict);

  if (freshConflicts.some((item) => conflictIdentity(item) === targetKey)) {
    // Roll back only if no other update has happened since our change.
    await Event.findOneAndUpdate(
      { _id: updatedEvent._id, __v: updatedEvent.__v },
      { $set: plan.rollback, $inc: { __v: 1 } },
      { runValidators: true }
    );

    return res.status(409).json({
      message: 'The proposed change did not remove the conflict. No resolution was recorded.',
    });
  }

  const changeSummary = plan.changeSummary;
  try {
    conflict.status = 'resolved';
    conflict.resolution = changeSummary;
    conflict.resolvedBy = req.user._id;
    conflict.resolvedAt = new Date();
    await conflict.save();
  } catch (error) {
    // If recording the resolution fails, attempt to restore the original event data.
    await Event.findOneAndUpdate(
      { _id: updatedEvent._id, __v: updatedEvent.__v },
      { $set: plan.rollback, $inc: { __v: 1 } },
      { runValidators: true }
    );
    throw error;
  }

  // Refresh current open conflicts. If this refresh fails, do not undo the valid
  // event update; the admin can run Detect Conflicts again.
  let conflictsRefreshed = true;
  try {
    await Conflict.deleteMany({ status: 'open' });
    if (freshConflicts.length) {
      await Conflict.insertMany(
        freshConflicts.map((item) => ({ ...item, status: 'open' }))
      );
    }
  } catch {
    conflictsRefreshed = false;
  }

  const savedEvent = await Event.findById(updatedEvent._id).populate(eventPopulate);
  res.json({
    message: 'AI conflict resolution applied successfully.',
    changed: true,
    changeSummary,
    conflictsRefreshed,
    event: savedEvent,
    conflictId: conflict._id,
  });
});

export const getAISuggestion = asyncHandler(async (req, res) => {
  const conflict = await Conflict.findById(req.params.id).populate('events');
  if (!conflict) return res.status(404).json({ message: 'Conflict not found.' });

  const events = await Event.find({ _id: { $in: conflict.events } }).populate('venue');
  const suggestion = await resolveConflictWithAI(conflict, events);
  conflict.aiSuggestion = suggestion.suggestion;
  await conflict.save();
  res.json(suggestion);
});

export const getConflictsByType = asyncHandler(async (req, res) => {
  const types = ['timing', 'venue', 'resource', 'staff', 'capacity'];
  const result = {};
  for (const type of types) {
    result[type] = await Conflict.countDocuments({ type, status: 'open' });
  }
  res.json(result);
});
