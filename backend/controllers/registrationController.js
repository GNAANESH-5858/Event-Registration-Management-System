import mongoose from 'mongoose';
import Registration from '../models/Registration.js';
import Event from '../models/Event.js';
import User from '../models/User.js';
import handleError from '../utils/handleError.js';

export const createRegistration = async (req, res) => {
    let bookedEvent = null;

    try {
        const { eventId, userId } = req.body ?? {};

        if (!mongoose.isValidObjectId(eventId)) {
            return res.status(400).json({ message: 'invalid eventId' });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'user not found' });
        }

        // Critical business rule: take one seat in a single atomic step,
        // only if the event is OPEN and still has space.
        bookedEvent = await Event.findOneAndUpdate(
            { _id: eventId, status: 'OPEN', $expr: { $lt: ['$registeredCount', '$capacity'] } },
            { $inc: { registeredCount: 1 } },
            { returnDocument: 'after' }
        );
        if (!bookedEvent) {
            return res.status(409).json({ message: 'event not found, full or closed' });
        }

        // That was the last seat: close registration automatically.
        if (bookedEvent.registeredCount >= bookedEvent.capacity) {
            await Event.updateOne({ _id: bookedEvent._id }, { $set: { status: 'FULL' } });
        }

        const registration = await Registration.create({
            eventId: bookedEvent._id,
            userId: user._id,
            eventTitle: bookedEvent.title,
            eventStartsAt: bookedEvent.startsAt,
            userName: user.name,
            userEmail: user.email
        });
        return res.status(201).json(registration);
    } catch (error) {
        // The seat was taken but the registration failed: give the seat back.
        if (bookedEvent) {
            await Event.updateOne(
                { _id: bookedEvent._id },
                { $inc: { registeredCount: -1 }, $set: { status: 'OPEN' } }
            );
        }
        return handleError(res, error, 'already registered for this event');
    }
};

export const getRegistrations = async (req, res) => {
    try {
        const filter = {};
        if (req.query.userId) {
            filter.userId = String(req.query.userId);
        }
        if (req.query.eventId) {
            filter.eventId = String(req.query.eventId);
        }
        const registrations = await Registration.find(filter).sort({ registeredAt: -1 });
        return res.status(200).json(registrations);
    } catch (error) {
        return handleError(res, error);
    }
};

export const cancelRegistration = async (req, res) => {
    try {
        const registration = await Registration.findById(req.params.id);
        if (!registration) {
            return res.status(404).json({ message: 'registration not found' });
        }
        if (registration.status === 'CANCELLED') {
            return res.status(400).json({ message: 'registration is already cancelled' });
        }

        registration.status = 'CANCELLED';
        await registration.save();

        await Event.updateOne(
            { _id: registration.eventId, registeredCount: { $gt: 0 } },
            { $inc: { registeredCount: -1 } }
        );
        await Event.updateOne(
            { _id: registration.eventId, status: 'FULL' },
            { $set: { status: 'OPEN' } }
        );

        return res.status(200).json(registration);
    } catch (error) {
        return handleError(res, error);
    }
};
