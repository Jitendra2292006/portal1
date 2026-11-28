// Optional: creates BCA 1st/2nd/3rd Year and sample subjects for the college.
//   npm run seed
// (The admin account itself is created/updated automatically from backend/.env when the server starts.)
// Safe to run again: existing records are skipped.
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const Sclass = require('./models/sclassSchema.js');
const Subject = require('./models/subjectSchema.js');
const { ensureAdmin } = require('./utils/ensureAdmin.js');

// Sample syllabus, edit freely from the Admin panel afterwards
const YEARS = {
    'BCA 1st Year': [
        ['Programming in C', 'BCA101'],
        ['Computer Fundamentals & Office Automation', 'BCA102'],
        ['Discrete Mathematics', 'BCA103'],
        ['Digital Logic', 'BCA104'],
        ['Communication Skills', 'BCA105'],
    ],
    'BCA 2nd Year': [
        ['Data Structures', 'BCA201'],
        ['Database Management Systems', 'BCA202'],
        ['Operating Systems', 'BCA203'],
        ['Object Oriented Programming', 'BCA204'],
        ['Computer Networks', 'BCA205'],
    ],
    'BCA 3rd Year': [
        ['Software Engineering', 'BCA301'],
        ['Python Programming', 'BCA302'],
        ['Web Technologies', 'BCA303'],
        ['Cyber Security', 'BCA304'],
        ['Major Project', 'BCA305'],
    ],
};

(async () => {
    if (!process.env.MONGO_URL) {
        console.error('MONGO_URL missing. Fill backend/.env first.');
        process.exit(1);
    }
    await mongoose.connect(process.env.MONGO_URL);

    // the admin + college come from ADMIN_* / COLLEGE_NAME in .env
    const admin = await ensureAdmin();

    for (const [yearName, subjects] of Object.entries(YEARS)) {
        let year = await Sclass.findOne({ sclassName: yearName, school: admin._id });
        if (!year) {
            year = await Sclass.create({ sclassName: yearName, school: admin._id });
            console.log(`Created ${yearName}`);
        }
        for (const [subName, subCode] of subjects) {
            const exists = await Subject.findOne({ subCode, sclassName: year._id });
            if (!exists) {
                await Subject.create({ subName, subCode, sessions: '0', sclassName: year._id, school: admin._id });
            }
        }
    }

    console.log('Seed done.');
    await mongoose.disconnect();
})().catch((err) => {
    console.error(err);
    process.exit(1);
});
