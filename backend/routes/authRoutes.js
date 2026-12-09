const exress = require('express');
const router = exress.Router();
const {registerUserController, loginUserController} = require('../controllers/authController');
router.post('/register', registerUserController);
router.post('/login', loginUserController);
module.exports = router;