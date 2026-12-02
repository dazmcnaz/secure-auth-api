require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');

mongoose.connect(process.env.MONGO_URI)
    .then(() => app.listen(process.env.PORT, () => console.log(`API on ${process.env.PORT}`)))
    .catch(err => { console.error('DB connection failed', err); process.exit(1); });