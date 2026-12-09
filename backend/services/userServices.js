const User = require('../models/User');
const bcrypt = require('bcryptjs'); 
const registerUser = async (userData) => {
    const salt = await bcrypt.genSalt(10);
    userData.password = await bcrypt.hash(userData.password, salt);
    await User.create(userData);
    return await User.save({validateBeforeSave: false});
   
};
module.exports = registerUser;