import express from 'express';
import { protect, adminOnly } from '../middleware/auth.js';
import * as ctrl from '../controllers/aiFeatureController.js';

const router = express.Router();

// All AI feature endpoints require a valid signed-in user.
router.use(protect);

router.post('/assistant/chat', ctrl.chatWithFestivalAssistant);
router.post('/replanner', ctrl.replanUserItinerary);
router.post('/translate', ctrl.translateFestivalContent);
router.get('/feedback-insights', adminOnly, ctrl.getFestivalFeedbackInsights);

export default router;