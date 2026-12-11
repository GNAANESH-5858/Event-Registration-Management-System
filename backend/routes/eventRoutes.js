import express from 'express';
import { createEvent, getEvents, getEventById } from '../controllers/eventController.js';
import authMiddleware, { allowRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', authMiddleware, allowRoles('ORGANIZER'), createEvent);
router.get('/', authMiddleware, getEvents);
router.get('/:id', authMiddleware, getEventById);

export default router;
