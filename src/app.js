const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const authRoutes = require('./routes/auth');

const app = express();

app.use(helmet());
app.use(cors({ 
    origin: process.env.CLIENT_ORIGIN, 
    credentials: true 
}));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.use('/api/auth', authRoutes);

app.use((err, req, res, next) =>
{
    console.error(err);
    res.status(500).json({ error: 'Internal server error.' });
});

module.exports = app;