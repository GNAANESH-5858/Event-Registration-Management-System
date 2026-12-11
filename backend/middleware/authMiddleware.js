import jwt from 'jsonwebtoken';

function authMiddleware(req, res, next) {
	const authorization = req.headers.authorization;
	const [scheme, token] = authorization ? authorization.trim().split(/\s+/) : [];

	if (scheme !== 'Bearer' || !token) {
		return res.status(401).json({ message: 'Authentication required' });
	}

	const secret = process.env.JWT_SECRET;
	if (!secret) {
		return res.status(500).json({ message: 'Authentication is not configured' });
	}

	try {
		req.user = jwt.verify(token, secret);
		return next();
	} catch (error) {
		if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError' || error.name === 'NotBeforeError') {
			return res.status(401).json({ message: 'Invalid or expired token' });
		}

		return next(error);
	}
}

export const allowRoles = (...roles) => (req, res, next) => {
	if (!roles.includes(req.user.role)) {
		return res.status(403).json({ message: 'Access denied' });
	}
	next();
};

export default authMiddleware;
