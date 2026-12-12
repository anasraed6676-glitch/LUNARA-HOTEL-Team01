// LUNARA HOTEL - educational backend. No extra npm packages required.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DATABASE = path.join(__dirname, 'database.json');
const PORT = Number(process.env.PORT || 3000);
const HOST = '127.0.0.1';

// JSON.parse reads the JSON text into a JavaScript object.
function readDatabase() {
    const data = JSON.parse(fs.readFileSync(DATABASE, 'utf8'));
    if (!Array.isArray(data.users) || !Array.isArray(data.bookings)) {
        throw new Error('Invalid database structure');
    }
    return data;
}

// JSON.stringify converts the object back to formatted JSON text.
// Write a temporary file first, then replace the original atomically.
function saveDatabase(data) {
    const temp = DATABASE + '.tmp';
    fs.writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
    fs.renameSync(temp, DATABASE);
}

// Fail visibly rather than silently replacing a damaged file.
if (!fs.existsSync(DATABASE)) saveDatabase({ users: [], bookings: [] });
readDatabase();

const sessions = new Map();
const COOKIE = 'lunara_session';
const TTL = 8 * 60 * 60 * 1000;
const packages = {
    relax: { name: 'Relax Package', price: 85 },
    romance: { name: 'Romance Package', price: 145 },
    family: { name: 'Family Package', price: 190 }
};
const floors = {
    '': ['No preference', 0], '1': ['1st Floor', 0],
    '2': ['2nd Floor', 5], '3': ['3rd Floor', 10],
    '4': ['4th Floor', 15], '5': ['5th Floor', 20]
};
const views = {
    none: ['No View', 0], garden: ['Garden View', 10],
    city: ['City View', 15], sea: ['Sea View', 25]
};

function reply(res, status, payload) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(payload));
}
function fail(status, message) {
    throw Object.assign(new Error(message), { status });
}
async function readBody(req) {
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) fail(415, 'Send JSON data.');
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
        size += chunk.length;
        if (size > 16384) fail(413, 'Request is too large.');
        chunks.push(chunk);
    }
    let data;
    try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
    catch { fail(400, 'Invalid JSON.'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) fail(400, 'Expected a JSON object.');
    return data;
}
function clean(value) { return typeof value === 'string' ? value.trim() : ''; }
function publicUser(user) {
    return { id: user.id, name: user.name, email: user.email, phone: user.phone };
}
function getToken(req) {
    return (req.headers.cookie || '').split(';').map(x => x.trim())
        .find(x => x.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
}
function getUser(req, db) {
    const token = getToken(req);
    const session = sessions.get(token);
    if (!session || session.expires <= Date.now()) {
        if (token) sessions.delete(token);
        return null;
    }
    return db.users.find(user => user.id === session.userId) || null;
}
function startSession(req, res, user) {
    sessions.delete(getToken(req));
    for (const [key, value] of sessions) if (value.expires <= Date.now()) sessions.delete(key);
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { userId: user.id, expires: Date.now() + TTL });
    res.setHeader('Set-Cookie', COOKIE + '=' + token + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800');
}
function hashPassword(password, salt) {
    return crypto.scryptSync(password, salt, 64).toString('hex');
}
function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(value + 'T00:00:00Z');
    return !isNaN(date) && date.toISOString().slice(0, 10) === value ? date : null;
}
function todayISO() {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

async function api(req, res, route) {
    // Local same-origin requests only; don't accept browser cross-site form posts.
    if (req.method === 'POST') {
        const origin = req.headers.origin;
        if (origin && origin !== 'http://' + req.headers.host) fail(403, 'Invalid origin.');
    }

    if (route === '/api/me' && req.method === 'GET') {
        const db = readDatabase();
        const user = getUser(req, db);
        return reply(res, 200, { user: user ? publicUser(user) : null });
    }

    if (route === '/api/register' && req.method === 'POST') {
        const body = await readBody(req);
        const name = clean(body.name);
        const email = clean(body.email).toLowerCase();
        const phone = clean(body.phone);
        const password = body.password;
        if (name.length < 3 || name.length > 70) fail(400, 'Enter a name between 3 and 70 characters.');
        if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Enter a valid email address.');
        if (!/^[+]?[0-9\s-]{8,18}$/.test(phone) || phone.replace(/\D/g,'').length < 8) fail(400, 'Enter a valid phone number.');
        if (typeof password !== 'string' || password.length < 8 || password.length > 128) fail(400, 'Password must contain 8 to 128 characters.');
        if (password !== body.confirm) fail(400, 'Passwords do not match.');
        const db = readDatabase();
        if (db.users.some(user => user.email === email)) fail(409, 'This email is already registered. Please sign in.');
        const salt = crypto.randomBytes(16).toString('hex');
        const user = { id: crypto.randomUUID(), name, email, phone, salt, passwordHash: hashPassword(password, salt), created: new Date().toISOString() };
        db.users.push(user);
        saveDatabase(db);
        startSession(req, res, user);
        return reply(res, 201, { user: publicUser(user) });
    }

    if (route === '/api/login' && req.method === 'POST') {
        const body = await readBody(req);
        const db = readDatabase();
        const user = db.users.find(u => u.email === clean(body.email).toLowerCase());
        if (!user || typeof body.password !== 'string' || body.password.length > 128) fail(401, 'Incorrect email or password.');
        const hash = hashPassword(body.password, user.salt);
        if (!crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(user.passwordHash, 'hex'))) fail(401, 'Incorrect email or password.');
        startSession(req, res, user);
        return reply(res, 200, { user: publicUser(user) });
    }

    if (route === '/api/logout' && req.method === 'POST') {
        sessions.delete(getToken(req));
        res.setHeader('Set-Cookie', COOKIE + '=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
        return reply(res, 200, { ok: true });
    }

    if (route === '/api/bookings' && req.method === 'GET') {
        const db = readDatabase();
        const user = getUser(req, db);
        if (!user) fail(401, 'Please sign in.');
        return reply(res, 200, { bookings: db.bookings.filter(b => b.userId === user.id) });
    }

    if (route === '/api/bookings' && req.method === 'POST') {
        const body = await readBody(req);
        const db = readDatabase();
        const user = getUser(req, db);
        if (!user) fail(401, 'Please register or sign in before booking.');
        if (!Object.hasOwn(packages, body.package) || !Object.hasOwn(floors, body.floor) || !Object.hasOwn(views, body.view)) fail(400, 'Choose valid booking options.');
        const start = validDate(body.checkIn);
        const end = validDate(body.checkOut);
        if (!start || !end || body.checkIn < todayISO()) fail(400, 'Choose valid stay dates.');
        const nights = (end - start) / 86400000;
        if (nights < 1 || nights > 30) fail(400, 'Choose a stay between 1 and 30 nights.');
        const rooms = Number(body.rooms);
        const guests = Number(body.guests);
        if (!Number.isInteger(rooms) || rooms < 1 || rooms > 3 || !Number.isInteger(guests) || guests < 1 || guests > 4 || guests > rooms * 4) fail(400, 'Invalid room or guest count.');
        const requests = clean(body.requests);
        if (requests.length > 400) fail(400, 'Special requests must not exceed 400 characters.');
        const pkg = packages[body.package];
        const [floor, floorPrice] = floors[body.floor];
        const [view, viewPrice] = views[body.view];
        // Never trust a price sent by the browser; calculate it here too.
        const booking = {
            reference: 'LNR-' + crypto.randomBytes(8).toString('hex').toUpperCase(),
            userId: user.id,
            name: user.name, email: user.email,
            packageName: pkg.name, checkIn: body.checkIn, checkOut: body.checkOut,
            nights, rooms, guests, floor, floorCharge: floorPrice * rooms * nights,
            view, viewCharge: viewPrice * rooms * nights,
            total: (pkg.price + floorPrice + viewPrice) * rooms * nights,
            requests, created: new Date().toISOString()
        };
        db.bookings.push(booking);
        saveDatabase(db);
        return reply(res, 201, { booking });
    }

    fail(404, 'API route not found.');
}

// Only public website files are served. database.json and server.js are private.
const publicFiles = new Set(['index.html', 'offers.html', 'booking.html', 'facilities.html', 'style.css', 'script.js']);
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon' };

const server = http.createServer(async (req, res) => {
    try {
        const route = new URL(req.url, 'http://localhost').pathname;
        if (route.startsWith('/api/')) return await api(req, res, route);
        if (!['GET', 'HEAD'].includes(req.method)) fail(405, 'Method not allowed.');
        const name = route === '/' ? 'index.html' : route.slice(1);
        if (!publicFiles.has(name) && !/^assets\/[a-zA-Z0-9._-]+\.(svg|png|jpe?g|webp|ico)$/i.test(name)) fail(404, 'Not found.');
        const file = path.join(__dirname, name);
        if (!fs.existsSync(file) || !fs.statSync(file).isFile()) fail(404, 'Not found.');
        res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
        if (req.method === 'HEAD') res.end();
        else fs.createReadStream(file).pipe(res);
    } catch (error) {
        if (!error.status) console.error(error);
        if (!res.headersSent) reply(res, error.status || 500, { error: error.status ? error.message : 'Server could not save or load data.' });
        else res.end();
    }
});
server.listen(PORT, HOST, () => console.log('LUNARA HOTEL ready: http://' + HOST + ':' + PORT + '\nData file: ' + DATABASE));
server.on('error', error => {
    console.error('Could not start server:', error.message);
    process.exitCode = 1;
});
