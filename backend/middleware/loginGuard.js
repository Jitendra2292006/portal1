const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// Wrong-password protection (kept in memory, resets when the server restarts):
//  - after 3 wrong tries a simple captcha is needed
//  - after 5 wrong tries the account/ip is locked for 15 minutes
const attempts = new Map();
const CAPTCHA_AFTER = 3;
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;

const keyOf = (req, role, id) => `${req.ip}|${role}|${String(id || '').trim().toLowerCase()}`;
const hash = (text) => crypto.createHmac('sha256', process.env.JWT_SECRET).update(text).digest('hex');

// "7 + 3 = ?" with a signed token that carries the answer, valid 5 minutes
const newCaptcha = () => {
    const a = 1 + Math.floor(Math.random() * 9);
    const b = 1 + Math.floor(Math.random() * 9);
    const token = jwt.sign({ h: hash(String(a + b)) }, process.env.JWT_SECRET, { expiresIn: '5m' });
    return { question: `${a} + ${b} = ?`, token };
};

const captchaOk = (token, answer) => {
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        return payload.h === hash(String(answer || '').trim());
    } catch (e) {
        return false;
    }
};

// Call first. Returns a reply object to send, or null when the login may continue.
const beforeLogin = (req, role, id) => {
    const key = keyOf(req, role, id);
    const entry = attempts.get(key);
    if (!entry) return null;
    if (entry.lockUntil) {
        if (Date.now() < entry.lockUntil) {
            const mins = Math.ceil((entry.lockUntil - Date.now()) / 60000);
            return { message: `Too many wrong attempts. Try again in ${mins} minute(s).`, locked: true };
        }
        attempts.delete(key);
        return null;
    }
    if (entry.fails >= CAPTCHA_AFTER && !captchaOk(req.body.captchaToken, req.body.captchaAnswer)) {
        return { message: 'Please solve the captcha', captchaRequired: true };
    }
    return null;
};

// Call on a wrong user / password. Returns the reply to send.
const loginFailed = (req, role, id, message) => {
    const key = keyOf(req, role, id);
    const entry = attempts.get(key) || { fails: 0 };
    entry.fails += 1;
    if (entry.fails >= MAX_FAILS) entry.lockUntil = Date.now() + LOCK_MS;
    attempts.set(key, entry);
    return entry.fails >= CAPTCHA_AFTER && !entry.lockUntil
        ? { message: `${message}. Solve the captcha for the next try`, captchaRequired: true }
        : { message };
};

const loginSucceeded = (req, role, id) => attempts.delete(keyOf(req, role, id));

module.exports = { newCaptcha, beforeLogin, loginFailed, loginSucceeded };
