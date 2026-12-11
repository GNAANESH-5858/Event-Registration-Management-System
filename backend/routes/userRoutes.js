import express from 'express';
import { createUser, getUsers, getUserById } from '../controllers/userController.js';
import validateUser from '../middleware/userMiddleware.js';
import authMiddleware, { allowRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', validateUser, createUser);
router.get('/', authMiddleware, allowRoles('ORGANIZER'), getUsers);
router.get('/:id', authMiddleware, allowRoles('ORGANIZER'), getUserById);

export default router;
