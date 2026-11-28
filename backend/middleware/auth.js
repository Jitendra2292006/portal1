const jwt = require('jsonwebtoken');

const secret = () => {
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set');
    return process.env.JWT_SECRET;
};

// Role levels: smaller number = more power
const LEVELS = { SuperAdmin: 1, Admin: 2, Teacher: 3, Student: 4 };

// Token given at login: { id, role, level }
const signToken = (user) =>
    jwt.sign({ id: String(user._id), role: user.role, level: LEVELS[user.role] }, secret(), { expiresIn: '7d' });

// Any logged-in user (Admin, Teacher or Student)
const requireAuth = (req, res, next) => {
    try {
        const header = req.headers.authorization || '';
        const token = header.startsWith('Bearer ') ? header.slice(7) : null;
        if (!token) return res.status(401).send({ message: 'Please log in first' });
        req.auth = jwt.verify(token, secret());
        next();
    } catch (err) {
        res.status(401).send({ message: 'Session expired. Please log in again.' });
    }
};

// Fills req.auth when a valid token is sent, but lets everyone through (used by signup,
// where a logged-in admin can add people without the college list)
const optionalAuth = (req, res, next) => {
    try {
        const header = req.headers.authorization || '';
        if (header.startsWith('Bearer ')) req.auth = jwt.verify(header.slice(7), secret());
    } catch (err) { /* ignore: treated as not logged in */ }
    next();
};

const deny = (res) => res.status(403).send({ message: 'You are not allowed to do this' });

// Logged in AND one of the given roles, e.g. requireRole('Admin', 'Teacher')
const requireRole = (...roles) => [
    requireAuth,
    (req, res, next) => (roles.includes(req.auth.role) ? next() : deny(res)),
];

// The listed roles, or the user themself (token id must equal :id in the URL)
// e.g. requireRoleOrSelf('Student', 'Admin', 'Teacher')  ->  Student only for their own record
const requireRoleOrSelf = (selfRole, ...roles) => [
    requireAuth,
    (req, res, next) =>
        roles.includes(req.auth.role) || (req.auth.role === selfRole && req.auth.id === req.params.id)
            ? next()
            : deny(res),
];

const requireAdmin = requireRole('Admin');

module.exports = { LEVELS, signToken, requireAuth, optionalAuth, requireRole, requireRoleOrSelf, requireAdmin };
