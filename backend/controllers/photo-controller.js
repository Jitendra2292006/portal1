const Admin = require('../models/adminSchema.js');
const Student = require('../models/studentSchema.js');
const Teacher = require('../models/teacherSchema.js');

const MODELS = { Admin, Student, Teacher };
const MAX_LENGTH = 70000; // characters of base64 = about 50 KB. The browser shrinks every photo to fit first.
const DATA_URL = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

// PUT /Photo/:role/:id   body { photo: "data:image/jpeg;base64,..." }  ("" removes the photo)
// Allowed: the person themself, or an Admin for a Student / Teacher
const setPhoto = async (req, res) => {
    try {
        const { role, id } = req.params;
        const Model = MODELS[role];
        if (!Model) return res.send({ message: 'Invalid request' });

        const isSelf = req.auth.role === role && req.auth.id === id;
        const adminForOther = req.auth.role === 'Admin' && role !== 'Admin';
        if (!isSelf && !adminForOther) return res.status(403).send({ message: 'You are not allowed to do this' });

        const photo = req.body.photo;
        if (photo === '' || photo === null) {
            await Model.findByIdAndUpdate(id, { $unset: { photo: '' } });
            return res.send({ photo: '' });
        }
        if (typeof photo !== 'string' || photo.length > MAX_LENGTH || !DATA_URL.test(photo)) {
            return res.send({ message: 'Please choose a JPG, PNG or WebP picture' });
        }

        const result = await Model.findByIdAndUpdate(id, { $set: { photo } }, { new: true }).select('+photo');
        if (!result) return res.send({ message: 'Not found' });
        res.send({ photo: result.photo });
    } catch (err) {
        res.status(500).json(err);
    }
};

module.exports = { setPhoto };
