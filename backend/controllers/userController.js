import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import handleError from '../utils/handleError.js';

export const createUser = async (req, res) => {
    try {
        const { name, email, password, role } = req.body ?? {};

        if (typeof password !== 'string' || password.length < 6) {
            return res.status(400).json({ message: 'password must be at least 6 characters' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({ name, email, password: hashedPassword, role });
        return res.status(201).json(user);
    } catch (error) {
        return handleError(res, error, 'email already exists');
    }
};

export const getUsers = async (req, res) => {
    try {
        const users = await User.find().sort({ createdAt: -1 });
        return res.status(200).json(users);
    } catch (error) {
        return handleError(res, error);
    }
};

export const getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'user not found' });
        }
        return res.status(200).json(user);
    } catch (error) {
        return handleError(res, error);
    }
};
