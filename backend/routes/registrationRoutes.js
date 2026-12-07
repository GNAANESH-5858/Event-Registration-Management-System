import express from 'express';
import {
    createRegistration,
    getRegistrations,
    cancelRegistration
} from '../controllers/registrationController.js';

const router = express.Router();

router.post('/', createRegistration);
router.get('/', getRegistrations);
router.patch('/:id/cancel', cancelRegistration);

export default router;
