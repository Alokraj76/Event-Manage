import { Settings } from '../models/Settings.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getSettings = asyncHandler(async (req, res) => {
  let settings = await Settings.findOne();
  if (!settings) settings = await Settings.create({});
  const data = settings.toObject();
  if (data.geminiApiKey) data.geminiApiKey = '••••••••' + data.geminiApiKey.slice(-4);
  res.json(data);
});

export const updateSettings = asyncHandler(async (req, res) => {
  let settings = await Settings.findOne();
  if (!settings) settings = new Settings();
  const data = { ...req.body };
  if (data.geminiApiKey?.startsWith('••••')) delete data.geminiApiKey;
  Object.assign(settings, data);
  await settings.save();
  res.json(settings);
});

export const getPublicSettings = asyncHandler(async (req, res) => {
  let settings = await Settings.findOne();
  if (!settings) settings = await Settings.create({});
  res.json({
    festivalName: settings.festivalName,
    festivalStartDate: settings.festivalStartDate,
    festivalEndDate: settings.festivalEndDate,
    contactEmail: settings.contactEmail,
  });
});
