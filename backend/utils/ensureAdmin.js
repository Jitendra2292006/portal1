const bcrypt = require('bcrypt');
const Admin = require('../models/adminSchema.js');
const SuperAdmin = require('../models/superAdminSchema.js');

// The one admin account lives in backend/.env (ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME, COLLEGE_NAME).
// Every time the server starts it makes the database match those values, so
//  - the first start creates the admin and the college,
//  - changing the password in .env (and restarting) is the ONLY way to change the admin password.
// Returns the admin document.
const ensureAdmin = async () => {
    const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    const name = process.env.ADMIN_NAME || 'Admin';
    const schoolName = process.env.COLLEGE_NAME || 'BCA Department';

    if (!email || !password) {
        throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are missing in backend/.env');
    }

    let admin = await Admin.findOne({ email });
    if (!admin) {
        admin = new Admin({
            name,
            email,
            password: await bcrypt.hash(password, 10),
            schoolName,
        });
        await admin.save();
        console.log(`Admin created: ${email}`);
        return admin;
    }

    let changed = false;
    const isHashed = /^\$2[aby]\$/.test(admin.password);
    const same = isHashed ? await bcrypt.compare(password, admin.password) : password === admin.password;
    if (!same || !isHashed) { admin.password = await bcrypt.hash(password, 10); changed = true; console.log('Admin password updated from .env'); }
    if (admin.name !== name) { admin.name = name; changed = true; }
    if (admin.schoolName !== schoolName) { admin.schoolName = schoolName; changed = true; }
    if (changed) await admin.save();
    return admin;
};

// Optional: SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD / SUPER_ADMIN_NAME in .env. Same rule as the admin:
// the password can only be changed by editing .env and restarting.
const ensureSuperAdmin = async () => {
    const email = String(process.env.SUPER_ADMIN_EMAIL || '').trim().toLowerCase();
    const password = process.env.SUPER_ADMIN_PASSWORD;
    if (!email || !password) return null;
    const name = process.env.SUPER_ADMIN_NAME || 'Super Admin';

    let user = await SuperAdmin.findOne({ email });
    if (!user) {
        user = await new SuperAdmin({ name, email, password: await bcrypt.hash(password, 10) }).save();
        console.log(`Super admin created: ${email}`);
        return user;
    }
    let changed = false;
    if (!(await bcrypt.compare(password, user.password))) { user.password = await bcrypt.hash(password, 10); changed = true; console.log('Super admin password updated from .env'); }
    if (user.name !== name) { user.name = name; changed = true; }
    if (changed) await user.save();
    return user;
};

module.exports = { ensureAdmin, ensureSuperAdmin };
