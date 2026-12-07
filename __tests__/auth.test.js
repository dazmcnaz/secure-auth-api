const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

jest.mock('../src/middleware/rateLimiters', () => ({
    authLimiter: (req, res, next) => next()
}));

const app = require('../src/app');
const User = require('../src/models/User');

const credentials = { email: 'test@example.com', password: 'correct-password-123' };

beforeAll(async () =>
{
    process.env.JWT_SECRET = 'test-only-secret';
    await mongoose.connect(
        process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/secure-auth-api-test',
        { serverSelectionTimeoutMS: 5000 }
    );
    await User.init();
}, 30000);

afterEach(async () =>
{
    await User.deleteMany({});
});

afterAll(async () =>
{
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
});

describe('POST /api/auth/register', () =>
{
    test('returns 201 and does not expose passwordHash', async () =>
    {
        const res = await request(app).post('/api/auth/register').send(credentials);

        expect(res.status).toBe(201);
        expect(res.body.user).toMatchObject({ email: credentials.email, role: 'user' });
        expect(JSON.stringify(res.body)).not.toContain('passwordHash');
    });

    test('returns 409 when the same email is registered twice', async () =>
    {
        const first = await request(app).post('/api/auth/register').send(credentials);
        const second = await request(app).post('/api/auth/register').send(credentials);

        expect(first.status).toBe(201);
        expect(second.status).toBe(409);
    });

    test('returns 400 for a query operator in place of the email', async () =>
    {
        const res = await request(app)
            .post('/api/auth/register')
            .send({ email: { $ne: null }, password: 'x' });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Email and password must be text values');
    });
});

describe('POST /api/auth/login', () =>
{
    test('returns 401 for the wrong password', async () =>
    {
        const registered = await request(app).post('/api/auth/register').send(credentials);
        expect(registered.status).toBe(201);

        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: credentials.email, password: 'wrong-password-123' });

        expect(res.status).toBe(401);
        expect(res.headers['set-cookie']).toBeUndefined();
    });
});

describe('GET /api/users/me', () =>
{
    test('returns 401 without a cookie, then 200 after logging in with an agent', async () =>
    {
        const anonymous = await request(app).get('/api/users/me');
        expect(anonymous.status).toBe(401);

        const agent = request.agent(app);

        const registered = await agent.post('/api/auth/register').send(credentials);
        expect(registered.status).toBe(201);

        const loggedIn = await agent.post('/api/auth/login').send(credentials);
        expect(loggedIn.status).toBe(200);

        const me = await agent.get('/api/users/me');
        expect(me.status).toBe(200);
        expect(me.body.user.email).toBe(credentials.email);
    });
});

describe('GET /health', () =>
{
    test('returns 200 and status ok', async () =>
    {
        const res = await request(app).get('/health');

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ status: 'ok' });
    });
});

describe('DELETE /api/users/:id', () =>
{
    const admin = { email: 'admin@example.com', password: 'admin-password-123' };

    const createAdmin = async () =>
        User.create({
            email: admin.email,
            passwordHash: await bcrypt.hash(admin.password, 4), // low cost keeps tests fast
            role: 'admin'
        });

    const loginAs = async (creds) =>
    {
        const agent = request.agent(app);
        const res = await agent.post('/api/auth/login').send(creds);
        expect(res.status).toBe(200);
        return agent;
    };

    test('returns 403 when a normal user tries to delete', async () =>
    {
        const registered = await request(app).post('/api/auth/register').send(credentials);
        const agent = await loginAs(credentials);

        const res = await agent.delete(`/api/users/${registered.body.user.id}`);

        expect(res.status).toBe(403);
    });

    test('returns 204 when an admin deletes a user, and the user is gone', async () =>
    {
        const registered = await request(app).post('/api/auth/register').send(credentials);
        await createAdmin();
        const agent = await loginAs(admin);

        const res = await agent.delete(`/api/users/${registered.body.user.id}`);

        expect(res.status).toBe(204);
        expect(await User.findById(registered.body.user.id)).toBeNull();
    });

    test('returns 400 for an invalid id and 404 for an unknown one', async () =>
    {
        await createAdmin();
        const agent = await loginAs(admin);

        const invalid = await agent.delete('/api/users/not-an-id');
        const unknown = await agent.delete(`/api/users/${new mongoose.Types.ObjectId()}`);

        expect(invalid.status).toBe(400);
        expect(unknown.status).toBe(404);
    });
});