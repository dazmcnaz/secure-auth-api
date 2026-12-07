const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', 12);

const register = async (req, res, next) =>
{
    try
    {
        const { email, password } = req.body;

        const existingUser = await User.findOne({ email });

        if (existingUser) 
        {
            return res.status(409).json({ error: 'User already exists' });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const user = await User.create({ email, passwordHash, role: 'user' });

        res.status(201).json({
            message: 'User registered',
            user: { id: user._id, email: user.email, role: user.role }
        });
    } 
    catch (err)
    {
        if (err.code === 11000)
        {
            return res.status(409).json({ error: 'User already exists' });
        }

        return next(err);
    }
}

const login = async (req, res, next) =>
{
    try
    {
        const { email, password } = req.body;

        const user = await User.findOne({ email }).select('+passwordHash');

        const passwordOk = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

        if (!user || !passwordOk)
        {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { sub: user._id.toString(), role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '15m', algorithm: 'HS256' }
        );

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 15 * 60 * 1000
        });

        res.status(200).json({
            message: 'Login successful',
            user: { id: user._id, email: user.email, role: user.role }
        });
    }
    catch (err)
    {
        return next(err);
    }
}

module.exports = {
    login,
    register
};