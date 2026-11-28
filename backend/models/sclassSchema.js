const mongoose = require("mongoose");

const sclassSchema = new mongoose.Schema({
    sclassName: {
        type: String,
        required: true,
    },
    // roll numbers of this year start with rollPrefix; students type only the last rollDigits digits
    rollPrefix: { type: String, default: '' },
    rollDigits: { type: Number, default: 0 },
    school: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'admin'
    },
}, { timestamps: true });

module.exports = mongoose.model("sclass", sclassSchema);

