const mongoose = require('mongoose');
const User = require('../models/User');

const getProfile = async (req, res, next) =>
{
    try
    {
        const user = await User.findById(req.user.sub);

        if (!user)
        {
            return res.status(404).json({ error: 'User not found' });
        }

        return res.status(200).json({
            user: { id: user._id, email: user.email, role: user.role }
        });
    }
    catch (err)
    {
        return next(err);
    }
};

const deleteUser = async (req, res, next) =>
{
    try
    {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id))
        {
            return res.status(400).json({ error: 'Invalid user ID' });
        }

        const user = await User.findByIdAndDelete(id);

        if (!user)
        {
            return res.status(404).json({ error: 'User not found' });
        }

        return res.status(204).end();
    }
    catch (err)
    {
        return next(err);
    }
};

module.exports = { getProfile, deleteUser };