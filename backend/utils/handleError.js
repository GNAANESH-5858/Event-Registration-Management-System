const handleError = (res, error, duplicateMessage = 'duplicate value') => {
    if (error.code === 11000) {
        return res.status(409).json({ message: duplicateMessage });
    }
    if (error.name === 'ValidationError') {
        return res.status(400).json({ message: error.message });
    }
    if (error.name === 'CastError') {
        return res.status(400).json({ message: `invalid ${error.path}` });
    }
    console.error(error);
    return res.status(500).json({ message: 'server error' });
};

export default handleError;
