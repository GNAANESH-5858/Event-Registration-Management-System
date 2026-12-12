import Event from '../models/Event.js';
import User from '../models/User.js';
import Registration from '../models/Registration.js';
import handleError from '../utils/handleError.js';

export const createEvent = async (req, res) => {
    try {
        const { title, description, venue, startsAt, endsAt, capacity } = req.body ?? {};

        const organizer = await User.findById(req.user.id);
        if (!organizer) {
            return res.status(404).json({ message: 'organizer not found' });
        }

        const event = await Event.create({
            title,
            description,
            venue,
            startsAt,
            endsAt,
            capacity,
            organizer: { userId: organizer._id, name: organizer.name }
        });
        return res.status(201).json(event);
    } catch (error) {
        return handleError(res, error);
    }
};

export const getEvents = async (req, res) => {
    try {
        const filter = {};
        if (req.query.status) {
            filter.status = String(req.query.status);
        }
        const events = await Event.find(filter).sort({ startsAt: 1 });
        return res.status(200).json(events);
    } catch (error) {
        return handleError(res, error);
    }
};

export const getEventById = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) {
            return res.status(404).json({ message: 'event not found' });
        }
        return res.status(200).json(event);
    } catch (error) {
        return handleError(res, error);
    }
};

export const updateEvent = async (req, res) => {
    try {
        const event = await Event.findOne({ _id: req.params.id, 'organizer.userId': req.user.id });
        if (!event) {
            return res.status(404).json({ message: 'event not found' });
        }

        const fields = ['title', 'description', 'venue', 'startsAt', 'endsAt', 'capacity'];
        for (const field of fields) {
            if (req.body?.[field] !== undefined) {
                event[field] = req.body[field];
            }
        }

        if (event.endsAt <= event.startsAt) {
            return res.status(400).json({ message: 'endsAt must be after startsAt' });
        }
        if (event.capacity < event.registeredCount) {
            return res.status(400).json({ message: 'capacity cannot be less than seats already taken' });
        }

        if (req.body?.status === 'CLOSED') {
            event.status = 'CLOSED';
        } else if (req.body?.status === 'OPEN' || event.status !== 'CLOSED') {
            event.status = event.registeredCount >= event.capacity ? 'FULL' : 'OPEN';
        }

        await event.save();
        await Registration.updateMany(
            { eventId: event._id },
            { $set: { eventTitle: event.title, eventStartsAt: event.startsAt } }
        );

        return res.status(200).json(event);
    } catch (error) {
        return handleError(res, error);
    }
};
