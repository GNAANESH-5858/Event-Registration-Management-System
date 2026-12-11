import express from 'express';
import {
    createRegistration,
    getRegistrations,
    cancelRegistration
} from '../controllers/registrationController.js';
import authMiddleware, { allowRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', authMiddleware, allowRoles('USER'), createRegistration);
router.get('/', authMiddleware, getRegistrations);
router.patch('/:id/cancel', authMiddleware, allowRoles('USER'), cancelRegistration);

export default router;
