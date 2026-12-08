import express from 'express';
import { createUser, getUsers, getUserById } from '../controllers/userController.js';
import validateUser from '../middleware/userMiddleware.js';

const router = express.Router();

router.post('/', validateUser, createUser);
router.get('/', getUsers);
router.get('/:id', getUserById);

export default router;
