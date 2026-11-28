const bcrypt = require('bcrypt');
const SuperAdmin = require('../models/superAdminSchema.js');
const Admin = require('../models/adminSchema.js');
const { signToken } = require('../middleware/auth.js');
const { beforeLogin, loginFailed, loginSucceeded } = require('../middleware/loginGuard.js');

// The super admin lives in backend/.env (SUPER_ADMIN_*). Only the super admin can create / disable admins.

const superAdminLogIn = async (req, res) => {
    try {
        const email = String(req.body.email || '').trim().toLowerCase();
        const stop = beforeLogin(req, 'SuperAdmin', email);
        if (stop) return res.send(stop);
        if (!email || !req.body.password) return res.send({ message: 'Email and password are required' });

        const user = await SuperAdmin.findOne({ email });
        if (!user) return res.send(loginFailed(req, 'SuperAdmin', email, 'User not found'));
        if (!(await bcrypt.compare(req.body.password, user.password))) {
            return res.send(loginFailed(req, 'SuperAdmin', email, 'Invalid password'));
        }
        loginSucceeded(req, 'SuperAdmin', email);

        user.password = undefined;
        res.send({ ...user.toJSON(), token: signToken(user) });
    } catch (err) {
        res.status(500).json(err);
    }
};

const listAdmins = async (req, res) => {
    try {
        res.send(await Admin.find({}, 'name email schoolName disabled').sort({ schoolName: 1 }));
    } catch (err) {
        res.status(500).json(err);
    }
};

const createAdmin = async (req, res) => {
    try {
        const name = String(req.body.name || '').trim();
        const email = String(req.body.email || '').trim().toLowerCase();
        const schoolName = String(req.body.schoolName || '').trim();
        const password = String(req.body.password || '');
        if (!name || !email || !schoolName) return res.send({ message: 'Name, email and college name are required' });
        if (!/^\S+@\S+\.\S+$/.test(email)) return res.send({ message: 'Enter a valid email' });
        if (password.length < 6) return res.send({ message: 'Password must be at least 6 characters' });

        if (await Admin.findOne({ email })) return res.send({ message: 'Email already exists' });
        if (await Admin.findOne({ schoolName })) return res.send({ message: 'College name already exists' });

        const admin = await new Admin({ name, email, schoolName, password: await bcrypt.hash(password, 10) }).save();
        admin.password = undefined;
        res.send(admin);
    } catch (err) {
        res.status(500).json(err);
    }
};

const setAdminDisabled = async (req, res) => {
    try {
        const admin = await Admin.findByIdAndUpdate(req.params.id, { $set: { disabled: !!req.body.disabled } }, { new: true });
        if (!admin) return res.send({ message: 'Admin not found' });
        admin.password = undefined;
        res.send(admin);
    } catch (err) {
        res.status(500).json(err);
    }
};

const resetAdminPassword = async (req, res) => {
    try {
        const password = String(req.body.password || '');
        if (password.length < 6) return res.send({ message: 'Password must be at least 6 characters' });
        const admin = await Admin.findByIdAndUpdate(req.params.id, { $set: { password: await bcrypt.hash(password, 10) } }, { new: true });
        res.send(admin ? { success: true } : { message: 'Admin not found' });
    } catch (err) {
        res.status(500).json(err);
    }
};

module.exports = { superAdminLogIn, listAdmins, createAdmin, setAdminDisabled, resetAdminPassword };
