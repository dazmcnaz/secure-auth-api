const validateRegisterInput = (req, res, next) => {
    const { email, password } = req.body;

    if (!email || !password) 
    {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    if (typeof email !== 'string' || typeof password !== 'string')
    {
        return res.status(400).json({ error: 'Email and password must be text values' });
    }

    const normalisedEmail = email.toLowerCase().trim();

    if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(normalisedEmail)) 
    {
        return res.status(400).json({ error: 'Please provide a valid email address' });
    }

    if (password.length < 8 || password.length > 72) 
    {
        return res.status(400).json({ error: 'Password must be between 8 and 72 characters' });
    }

    req.body = {
        email: normalisedEmail,
        password
    };

    next();
};

const validateLoginInput = (req, res, next) =>
{
    const { email, password } = req.body;

    if (!email || !password)
    {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    if (typeof email !== 'string' || typeof password !== 'string') 
    {
        return res.status(400).json({ error: 'Email and password must be text values' });
    }

    req.body = {
        email: email.toLowerCase().trim(),
        password,
    };

    next();
};

module.exports = { validateLoginInput, validateRegisterInput };