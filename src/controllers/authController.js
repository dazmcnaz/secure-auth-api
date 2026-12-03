const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const register = async (req, res) =>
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
            data: {
                id: user._id,
                email: user.email,
                role: user.role
            }
        });
    } 
    catch (error) 
    {
        return res.status(500).json({ error: 'Internal server error.'});
    }
}

const login = async (req, res) =>
{
    try
    {
        const { email, password } = req.body;

        const user = await User.findOne({ email }).select('+passwordHash');

        if (!user || !(await bcrypt.compare(password, user.passwordHash)))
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
    catch(err)
    {
        return res.status(500).json({ error: 'Internal server error.'});
    }
}

module.exports = {
    login,
    register
};