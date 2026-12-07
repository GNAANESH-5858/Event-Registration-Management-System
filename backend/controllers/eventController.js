import Event from '../models/Event.js';
import User from '../models/User.js';
import handleError from '../utils/handleError.js';

export const createEvent = async (req, res) => {
    try {
        const { title, description, venue, startsAt, endsAt, capacity, organizerId } = req.body ?? {};

        const organizer = await User.findById(organizerId);
        if (!organizer) {
            return res.status(404).json({ message: 'organizer not found' });
        }
        if (organizer.role !== 'ORGANIZER') {
            return res.status(403).json({ message: 'only organizers can create events' });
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
