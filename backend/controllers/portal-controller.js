// Public: names and the university link shown on the login page and the home pages.
// Set UNIVERSITY_NAME and UNIVERSITY_URL in backend/.env.
const portalInfo = (req, res) => {
    res.send({
        universityName: process.env.UNIVERSITY_NAME || '',
        universityUrl: process.env.UNIVERSITY_URL || '',
    });
};

module.exports = { portalInfo };
