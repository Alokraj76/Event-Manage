
import { Event } from '../models/Event.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const populateEvent = [
  { path: 'category' },
  { path: 'venue' },
  { path: 'organizer' },
  { path: 'brands' },
  { path: 'resources.resource' },
  { path: 'staff' },
];

export const getEvents = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.query.category) filter.category = req.query.category;
  if (req.query.venue) filter.venue = req.query.venue;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.featured === 'true') filter.isFeatured = true;

  if (req.query.search) {
    filter.title = { $regex: req.query.search, $options: 'i' };
  }

  if (req.query.date) {
    const d = new Date(req.query.date);
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    filter.date = { $gte: d, $lt: next };
  }

  if (req.query.upcoming === 'true') {
    filter.date = { $gte: new Date() };
    filter.status = { $in: ['scheduled', 'published'] };
  }

  const events = await Event.find(filter)
    .populate(populateEvent)
    .sort({ date: 1, startTime: 1 });

  res.json(events);
});

export const getEventById = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id).populate(populateEvent);

  if (!event) {
    return res.status(404).json({ message: 'Event not found' });
  }

  res.json(event);
});

// Create event with Cloudinary poster upload
export const createEvent = asyncHandler(async (req, res) => {
  const data = { ...req.body };

  // Ignore any poster value sent separately by the frontend.
  delete data.poster;

  // Save the permanent Cloudinary image URL.
  if (req.file) {
    data.poster = req.file.path;
  }
  // console.log('Uploaded file:', req.file);
  const event = await Event.create(data);

  const populatedEvent = await Event.findById(event._id)
    .populate(populateEvent);

  res.status(201).json(populatedEvent);
});

// Update event and optionally replace its poster
export const updateEvent = asyncHandler(async (req, res) => {
  const data = { ...req.body };

  // Preserve the existing poster if no new image is uploaded.
  delete data.poster;

  // Save the new Cloudinary URL when a poster is uploaded.
  if (req.file) {
    data.poster = req.file.path;
  }

  const event = await Event.findByIdAndUpdate(
    req.params.id,
    { $set: data },
    {
      new: true,
      runValidators: true,
    }
  ).populate(populateEvent);

  if (!event) {
    return res.status(404).json({ message: 'Event not found' });
  }

  res.json(event);
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const event = await Event.findByIdAndDelete(req.params.id);

  if (!event) {
    return res.status(404).json({ message: 'Event not found' });
  }

  res.json({ message: 'Event deleted' });
});

export const cancelEvent = asyncHandler(async (req, res) => {
  const event = await Event.findByIdAndUpdate(
    req.params.id,
    { status: 'cancelled' },
    { new: true }
  ).populate(populateEvent);

  if (!event) {
    return res.status(404).json({ message: 'Event not found' });
  }

  res.json(event);
});

export const rescheduleEvent = asyncHandler(async (req, res) => {
  const { date, startTime, endTime, venue } = req.body;

  const event = await Event.findByIdAndUpdate(
    req.params.id,
    {
      date,
      startTime,
      endTime,
      venue,
      status: 'scheduled',
    },
    { new: true, runValidators: true }
  ).populate(populateEvent);

  if (!event) {
    return res.status(404).json({ message: 'Event not found' });
  }

  res.json(event);
});

export const toggleFeatured = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);

  if (!event) {
    return res.status(404).json({ message: 'Event not found' });
  }

  event.isFeatured = !event.isFeatured;
  await event.save();

  res.json(
    await Event.findById(event._id).populate(populateEvent)
  );
});

export const getLiveEvents = asyncHandler(async (req, res) => {
  const now = new Date();
  const today = now.toISOString().split('T')[0];

  const events = await Event.find({
    status: 'published',
    date: {
      $gte: new Date(today),
      $lt: new Date(new Date(today).getTime() + 86400000),
    },
  }).populate(populateEvent);

  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const live = events.filter((e) => {
    const [sh, sm] = e.startTime.split(':').map(Number);
    const [eh, em] = e.endTime.split(':').map(Number);

    return (
      currentMinutes >= sh * 60 + sm &&
      currentMinutes <= eh * 60 + em
    );
  });

  res.json(live);
});
