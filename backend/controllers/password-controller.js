const crypto = require('crypto');
const bcrypt = require('bcrypt');
const Student = require('../models/studentSchema.js');
const Teacher = require('../models/teacherSchema.js');

// Admin is deliberately missing: the admin password can only be changed in backend/.env
const MODELS = { Student, Teacher };
const FRONTEND_URL = () => process.env.FRONTEND_URL || 'http://localhost:3000';
const GENERIC = { message: 'If an account with this email exists, a reset link has been sent.' };

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Sends through SMTP when configured (SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM).
// Without SMTP the link is printed in the backend console, handy while developing.
const sendResetMail = async (to, link) => {
    if (process.env.SMTP_HOST) {
        try {
            const nodemailer = require('nodemailer');
            const transporter = nodemailer.createTransport({
                host: process.env.SMTP_HOST,
                port: Number(process.env.SMTP_PORT || 587),
                secure: process.env.SMTP_SECURE === 'true',
                auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
            });
            await transporter.sendMail({
                from: process.env.SMTP_FROM || process.env.SMTP_USER,
                to,
                subject: 'BCA Portal - reset your password',
                text: `Use this link to set a new password (valid for 30 minutes):\n${link}\n\nIf you did not ask for this, ignore this email.`,
            });
            return;
        } catch (err) {
            console.log('Could not send reset email:', err.message);
        }
    }
    console.log(`[password reset] ${to}: ${link}`);
};

const forgotPassword = async (req, res) => {
    try {
        const { role } = req.body;
        const email = String(req.body.email || '').trim().toLowerCase();
        const Model = MODELS[role];
        if (!Model || !email) return res.send({ message: 'Email is required' });

        // a student must give the roll number AND the email saved in the account
        const user = role === 'Student'
            ? await Model.findOne({ rollNum: Number(req.body.rollNum) || -1, email })
            : await Model.findOne({ email });
        if (user) {
            const token = crypto.randomBytes(32).toString('hex');
            user.resetTokenHash = hashToken(token);
            user.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
            await user.save();
            await sendResetMail(email, `${FRONTEND_URL()}/reset-password/${role}/${token}`);
        }
        res.send(GENERIC);
    } catch (err) {
        res.status(500).json(err);
    }
};

const resetPassword = async (req, res) => {
    try {
        const { role, token, password } = req.body;
        const Model = MODELS[role];
        if (!Model || !token) return res.send({ message: 'Invalid reset link' });
        if (!password || password.length < 6) return res.send({ message: 'Password must be at least 6 characters' });

        const user = await Model.findOne({
            resetTokenHash: hashToken(token),
            resetTokenExpires: { $gt: new Date() },
        });
        if (!user) return res.send({ message: 'This reset link is invalid or has expired' });

        user.password = await bcrypt.hash(password, 10);
        user.resetTokenHash = undefined;
        user.resetTokenExpires = undefined;
        await user.save();
        res.send({ success: true });
    } catch (err) {
        res.status(500).json(err);
    }
};

module.exports = { forgotPassword, resetPassword };

// Logged-in student / faculty changes their own password
const changePassword = async (req, res) => {
    try {
        const { role, id } = req.auth;
        const Model = MODELS[role];
        if (!Model) return res.status(403).send({ message: 'The admin password can only be changed in the server settings (.env)' });

        const { currentPassword, newPassword } = req.body;
        if (!newPassword || newPassword.length < 6) return res.send({ message: 'New password must be at least 6 characters' });

        const user = await Model.findById(id);
        if (!user) return res.send({ message: 'Account not found' });
        if (!(await bcrypt.compare(String(currentPassword || ''), user.password))) {
            return res.send({ message: 'Current password is wrong' });
        }
        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();
        res.send({ success: true });
    } catch (err) {
        res.status(500).json(err);
    }
};

module.exports.changePassword = changePassword;
