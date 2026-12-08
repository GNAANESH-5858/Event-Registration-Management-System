
const validateUser = (req, res, next) => {
  const { email } = req.body ?? {};

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (typeof email === 'string' && !emailRegex.test(email.trim())) {
    return res.status(400).json({ message: 'Invalid email format.' });
  }
  next();
};

export default validateUser;
