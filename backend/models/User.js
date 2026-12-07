import mongoose from 'mongoose';
import { ROLES } from './constants.js';
const userSchema = new mongoose.Schema({
    name:{type:String, required:true,trim:true},
    email:{type:String, required:true,trim:true,unique:true,lowercase:true},
    password:{type:String, required:true,select:false},
    role:{type:String, enum:ROLES, default:'USER',required:true}
},{
    collection:'users',
    timestamps:true,
    versionKey:false,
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
userSchema.index({ role: 1 , createdAt: -1 });


export default mongoose.model('User', userSchema);