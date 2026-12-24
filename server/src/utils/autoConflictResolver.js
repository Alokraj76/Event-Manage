import { detectAllConflicts, parseTime } from './conflictDetector.js';

const idOf = (value) => String(value?._id ?? value);
const toObject = (event) =>
  typeof event.toObject === 'function' ? event.toObject() : { ...event };

const conflictKey = (conflict) =>
  `${conflict.type}:${(conflict.events || []).map(idOf).sort().join(':')}`;

const formatTime = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
};

const toStoredUpdate = (update) => {
  const stored = { ...update };

  if (Object.prototype.hasOwnProperty.call(stored, 'venue')) {
    stored.venue = stored.venue ? idOf(stored.venue) : null;
  }

  if (stored.staff) {
    stored.staff = stored.staff.map(idOf);
  }

  if (stored.resources) {
    stored.resources = stored.resources.map((item) => ({
      resource: idOf(item.resource),
      quantity: item.quantity ?? 1,
    }));
  }

  return stored;
};

const getStoredState = (event, fields) => {
  const state = {};

  for (const field of fields) {
    if (field === 'venue') {
      state.venue = event.venue ? idOf(event.venue) : null;
    } else if (field === 'staff') {
      state.staff = (event.staff || []).map(idOf);
    } else if (field === 'resources') {
      state.resources = (event.resources || []).map((item) => ({
        resource: idOf(item.resource),
        quantity: item.quantity ?? 1,
      }));
    } else {
      state[field] = event[field];
    }
  }

  return state;
};

const hasSameTargetConflict = (conflicts, targetKey) =>
  conflicts.some((item) => conflictKey(item) === targetKey);

/**
 * Finds a real, database-backed fix. Every candidate is checked with the
 * same conflict detector before it can be returned for persistence.
 */
export const createAutoResolutionPlan = ({
  conflict,
  events,
  venues,
  resources,
  staff,
}) => {
  const targetKey = conflictKey(conflict);
  const baselineConflicts = detectAllConflicts(events.map(toObject));
  const baselineKeys = new Set(baselineConflicts.map(conflictKey));

  if (!baselineKeys.has(targetKey)) {
    return { alreadyResolved: true };
  }

  const relatedEvents = (conflict.events || [])
    .map((eventId) => events.find((event) => idOf(event._id) === idOf(eventId)))
    .filter(Boolean);

  if (!relatedEvents.length) {
    return { error: 'The events linked to this conflict could not be found.' };
  }

  // In this project, larger priority values are sorted first by the AI scheduler.
  // Therefore, move the lower-priority event and preserve the higher-priority one.
  const target = [...relatedEvents].sort((a, b) => {
    const priorityDiff = Number(a.priority ?? 5) - Number(b.priority ?? 5);
    if (priorityDiff !== 0) return priorityDiff;
    return Number(a.registrationCount ?? 0) - Number(b.registrationCount ?? 0);
  })[0];

  const targetId = idOf(target._id);

  const evaluate = (update, changeSummary) => {
    const candidateEvents = events.map((event) => {
      const plain = toObject(event);
      if (idOf(plain._id) === targetId) Object.assign(plain, update);
      return plain;
    });

    const candidateConflicts = detectAllConflicts(candidateEvents);
    if (hasSameTargetConflict(candidateConflicts, targetKey)) return null;

    // Do not apply a fix that creates a different conflict elsewhere.
    const createsNewConflict = candidateConflicts.some(
      (item) => !baselineKeys.has(conflictKey(item))
    );
    if (createsNewConflict) return null;

    const fields = Object.keys(update);
    return {
      alreadyResolved: false,
      eventId: targetId,
      update: toStoredUpdate(update),
      rollback: getStoredState(target, fields),
      changeSummary,
    };
  };

  if (conflict.type === 'timing') {
    const duration = parseTime(target.endTime) - parseTime(target.startTime);
    if (!Number.isFinite(duration) || duration <= 0) {
      return { error: 'The selected event has an invalid start or end time.' };
    }

    // Try 15-minute slots between 08:00 and 22:00, preserving event duration.
    const currentStart = parseTime(target.startTime);
    const slots = [];
    for (let start = 8 * 60; start + duration <= 22 * 60; start += 15) {
      if (start !== currentStart) slots.push(start);
    }
    slots.sort((a, b) => Math.abs(a - currentStart) - Math.abs(b - currentStart));

    for (const start of slots) {
      const update = {
        startTime: formatTime(start),
        endTime: formatTime(start + duration),
      };
      const plan = evaluate(
        update,
        `Automatically moved "${target.title}" from ${target.startTime}-${target.endTime} to ${update.startTime}-${update.endTime} on the same date.`
      );
      if (plan) return plan;
    }

    return { error: 'No conflict-free time slot was found between 08:00 and 22:00. No event was changed.' };
  }

  if (conflict.type === 'venue' || conflict.type === 'capacity') {
    const expectedAudience = Number(target.expectedAudience || 0);
    const candidates = venues
      .filter((venue) =>
        idOf(venue._id) !== idOf(target.venue) &&
        venue.isAvailable !== false &&
        venue.isBlocked !== true &&
        Number(venue.capacity || 0) >= expectedAudience
      )
      .sort((a, b) => Number(a.capacity) - Number(b.capacity));

    for (const venue of candidates) {
      const plan = evaluate(
        { venue },
        `Automatically moved "${target.title}" to the available venue "${venue.name}" (capacity ${venue.capacity}).`
      );
      if (plan) return plan;
    }

    return { error: 'No available venue with sufficient capacity and no new conflicts was found. No event was changed.' };
  }

  if (conflict.type === 'staff') {
    const currentStaffIds = (target.staff || []).map(idOf);
    const otherEvent = relatedEvents.find((event) => idOf(event._id) !== targetId);
    const otherStaffIds = new Set((otherEvent?.staff || []).map(idOf));
    const sharedStaffId = conflict.staff
      ? idOf(conflict.staff)
      : currentStaffIds.find((staffId) => otherStaffIds.has(staffId));

    const index = (target.staff || []).findIndex((member) => idOf(member) === sharedStaffId);
    if (index < 0) return { error: 'The conflicting staff assignment could not be identified.' };

    const oldStaff = target.staff[index];
    const candidates = staff.filter((member) =>
      member.isAvailable !== false &&
      idOf(member._id) !== sharedStaffId &&
      (!oldStaff?.role || member.role === oldStaff.role)
    );

    for (const replacement of candidates) {
      const nextStaff = [...target.staff];
      nextStaff[index] = replacement;
      const plan = evaluate(
        { staff: nextStaff },
        `Reassigned "${target.title}" from ${oldStaff.name || 'the conflicting staff member'} to ${replacement.name}.`
      );
      if (plan) return plan;
    }

    return { error: 'No available replacement staff member could be assigned safely. No event was changed.' };
  }

  if (conflict.type === 'resource') {
    const resourceId = conflict.resource ? idOf(conflict.resource) : null;
    const index = (target.resources || []).findIndex(
      (item) => idOf(item.resource) === resourceId
    );

    if (index < 0) return { error: 'The conflicting resource assignment could not be identified.' };

    const currentItem = target.resources[index];
    const currentResource = currentItem.resource;
    const requiredType = currentResource?.type;
    const requiredQuantity = Number(currentItem.quantity || 1);
    const candidates = resources
      .filter((resource) =>
        idOf(resource._id) !== resourceId &&
        resource.isAvailable !== false &&
        Number(resource.available || 0) >= requiredQuantity &&
        (!requiredType || resource.type === requiredType)
      )
      .sort((a, b) => Number(a.available) - Number(b.available));

    for (const replacement of candidates) {
      const nextResources = target.resources.map((item, i) =>
        i === index ? { ...item, resource: replacement } : item
      );
      const plan = evaluate(
        { resources: nextResources },
        `Replaced resource "${currentResource?.name || 'current resource'}" with "${replacement.name}" for "${target.title}".`
      );
      if (plan) return plan;
    }

    return { error: 'No compatible available replacement resource was found. No event was changed.' };
  }

  return { error: `Automatic resolution is not configured for conflict type: ${conflict.type}.` };
};
