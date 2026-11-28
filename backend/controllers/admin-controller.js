const bcrypt = require('bcrypt');
const Admin = require('../models/adminSchema.js');
const { signToken } = require('../middleware/auth.js');
const { beforeLogin, loginFailed, loginSucceeded } = require('../middleware/loginGuard.js');

// The admin account itself is created from the server (values in backend/.env, or by the super admin).
// There is no public or in-app way to register or edit an admin.

const adminLogIn = async (req, res) => {
    try {
        const email = String(req.body.email || '').trim().toLowerCase();
        const stop = beforeLogin(req, 'Admin', email);
        if (stop) return res.send(stop);
        if (!email || !req.body.password) return res.send({ message: "Email and password are required" });

        const admin = await Admin.findOne({ email }).select('+photo');
        if (!admin) return res.send(loginFailed(req, 'Admin', email, 'User not found'));

        // bcrypt hash, or a legacy plain-text password from older data
        const isHashed = /^\$2[aby]\$/.test(admin.password);
        const validated = isHashed
            ? await bcrypt.compare(req.body.password, admin.password)
            : req.body.password === admin.password;
        if (!validated) return res.send(loginFailed(req, 'Admin', email, 'Invalid password'));

        if (admin.disabled) return res.send({ message: 'This account has been disabled. Contact the super admin.' });
        loginSucceeded(req, 'Admin', email);

        admin.password = undefined;
        res.send({ ...admin.toJSON(), token: signToken(admin) });
    } catch (err) {
        res.status(500).json(err);
    }
};

const getAdminDetail = async (req, res) => {
    try {
        let admin = await Admin.findById(req.params.id).select('+photo');
        if (admin) {
            admin.password = undefined;
            res.send(admin);
        }
        else {
            res.send({ message: "No admin found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
}

module.exports = { adminLogIn, getAdminDetail };
