const validateSecretKey = (req, res, next) => {
    const secretKey = req.headers['x-secret-key'];

    if (!secretKey || secretKey !== process.env.API_SECRET_KEY) {
        return res.status(401).json({ message: 'Invalid or missing Secret Key' });
    }

    next();
};

module.exports = { validateSecretKey };
