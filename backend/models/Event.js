import mongoose from 'mongoose';
import { EVENT_STATUS } from './constants.js';

const organizerSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true }
}, { _id: false });

const eventSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    venue: { type: String, required: true, trim: true },
    startsAt: { type: Date, required: true },
    endsAt: {
        type: Date,
        required: true,
        validate: {
            validator: function (value) {
                return !this.startsAt || value > this.startsAt;
            },
            message: 'endsAt must be after startsAt'
        }
    },
    capacity: {
        type: Number,
        required: true,
        min: [1, 'capacity must be at least 1'],
        validate: {
            validator: Number.isInteger,
            message: 'capacity must be a whole number'
        }
    },
    registeredCount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: EVENT_STATUS, default: 'OPEN' },
    organizer: { type: organizerSchema, required: true }
}, {
    collection: 'events',
    timestamps: true,
    versionKey: false
});

eventSchema.index({ 'organizer.userId': 1, startsAt: -1 });
eventSchema.index({ status: 1, startsAt: 1 });

export default mongoose.model('Event', eventSchema);