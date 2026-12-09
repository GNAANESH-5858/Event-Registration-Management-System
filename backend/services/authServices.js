const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const createToken = (user) => {
	if (!process.env.JWT_SECRET) {
		throw new Error('JWT_SECRET is not configured');
	}

	return jwt.sign(
		{ id: user._id, role: user.role },
		process.env.JWT_SECRET,
		{ expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
	);
};

const registerUser = async (userData) => {
	const { name, email, password, ...userFields } = userData;
	if (!name || !email || !password) {
		throw new Error('Name, email, and password are required');
	}

	const normalizedEmail = email.trim().toLowerCase();
	const existingUser = await User.findOne({ email: normalizedEmail });
	if (existingUser) throw new Error('An account with this email already exists');

	const hashedPassword = await bcrypt.hash(password, 12);
	const user = await User.create({
		...userFields,
		name: name.trim(),
		email: normalizedEmail,
		password: hashedPassword,
	});

	return { user, token: createToken(user) };
};

const loginUser = async ({ email, password } = {}) => {
	if (!email || !password) throw new Error('Email and password are required');

	const user = await User.findOne({ email: email.trim().toLowerCase() });
	if (!user || !(await bcrypt.compare(password, user.password))) {
		throw new Error('Invalid email or password');
	}

	return { user, token: createToken(user) };
};

module.exports = { registerUser, loginUser };
