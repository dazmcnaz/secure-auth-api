const jwt = require('jsonwebtoken');

const protect = (req, res, next) => {
    const cookieToken = req.cookies.token;

    if (!cookieToken)
    {
        return res.status(401).json({ error: 'Not authorised' });
    }

    try
    {
        req.user = jwt.verify(cookieToken, process.env.JWT_SECRET, { algorithms: ['HS256'] });

        return next();
    }
    catch
    {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
};

const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) 
        {
            return res.status(401).json({ error: 'Not authorised' });
        }

        if (!allowedRoles.includes(req.user.role)) 
        {
            return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
        }

        next();
    };
};

module.exports = {
    protect,
    requireRole
};