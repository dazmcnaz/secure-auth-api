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

module.exports = { validateLoginInput };