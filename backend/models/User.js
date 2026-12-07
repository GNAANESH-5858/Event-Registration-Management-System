const {ROLES} = require('./constants');
const User = new mongoose.Schema({
    name:{type:String, required:true,trim:true},
    email:{type:String, required:true,trim:true,unique:true},
    password:{type:String, required:true,trim:true},
    role:{type:String, enum:ROLES, default:'USER',required:true},
    createdAt:{type:Date, default:Date.now},
    updatedAt:{type:Date, default:Date.now}
},{
    collection:'users',
    timestamps:true,
    versionKey:'version 1.0',
    toJSON: {
        transform: function(doc, ret) {
            delete ret.password;
            return ret;
        }
    },
    toObject: {
        transform: function(doc, ret) {
            delete ret.password;
            return ret;
        }
    }
});
User.index({ role: 1 , createdAt: -1 });


module.exports = mongoose.model('users',User);