const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');

const app = express();

app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS ?? 1));

if (process.env.EXPOSE_IP === 'true') {
  app.get('/ip', (req, res) => res.json({ ip: req.ip, xff: req.headers['x-forwarded-for'] }));
}

app.use(helmet());
app.use(cors({ 
    origin: process.env.CLIENT_ORIGIN, 
    credentials: true 
}));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

app.use((err, req, res, next) =>
{
    if (err.type === 'entity.parse.failed')
    {
        return res.status(400).json({ error: 'Invalid JSON' });
    }

    console.error(err);
    res.status(500).json({ error: 'Internal server error.' });
});

module.exports = app;