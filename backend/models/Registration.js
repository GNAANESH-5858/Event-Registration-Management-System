import mongoose from 'mongoose';
import { REGISTRATION_STATUS } from './constants.js';

const registrationSchema = new mongoose.Schema({
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    eventTitle: { type: String, required: true },
    eventStartsAt: { type: Date, required: true },
    userName: { type: String, required: true },
    userEmail: { type: String, required: true, lowercase: true },
    status: { type: String, enum: REGISTRATION_STATUS, default: 'CONFIRMED' }
}, {
    collection: 'registrations',
    versionKey: false,
    timestamps: { createdAt: 'registeredAt', updatedAt: 'updatedAt' }
});

registrationSchema.index({ eventId: 1, userId: 1 }, { unique: true });
registrationSchema.index({ userId: 1, eventStartsAt: -1 });
registrationSchema.index({ eventId: 1, status: 1 });

export default mongoose.model('Registration', registrationSchema);