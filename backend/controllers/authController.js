import { loginUser } from '../services/authServices.js';
import handleError from '../utils/handleError.js';

export const loginUserController = async (req, res) => {
    try {
        const { email, password } = req.body ?? {};

        if (typeof email !== 'string' || typeof password !== 'string') {
            return res.status(400).json({ message: 'email and password are required' });
        }

        const result = await loginUser(email, password);
        if (!result) {
            return res.status(401).json({ message: 'invalid email or password' });
        }

        return res.status(200).json(result);
    } catch (error) {
        return handleError(res, error);
    }
};
