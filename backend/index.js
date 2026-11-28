const express = require("express")
const cors = require("cors")
const mongoose = require("mongoose")
const dotenv = require("dotenv")
dotenv.config();

const app = express()
const Routes = require("./routes/route.js")
const { ensureAdmin, ensureSuperAdmin } = require("./utils/ensureAdmin.js")

const PORT = process.env.PORT || 5000

for (const name of ["MONGO_URL", "JWT_SECRET", "ADMIN_EMAIL", "ADMIN_PASSWORD"]) {
    if (!process.env[name]) {
        console.error(`${name} is missing. Add it to backend/.env (or the Environment settings on Render).`)
        process.exit(1)
    }
}

app.use(express.json({ limit: '10mb' }))
// CORS_ORIGINS=https://your-frontend.vercel.app (comma separated). Empty = allow all.
const origins = (process.env.CORS_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean)
app.use(cors(origins.length ? { origin: origins } : undefined))

// Render / uptime checks
app.get('/health', (req, res) => res.send({ ok: true }))

mongoose
    .connect(process.env.MONGO_URL)
    .then(async () => {
        console.log("Connected to MongoDB")
        await ensureAdmin()
        await ensureSuperAdmin()
    })
    .catch((err) => console.log("STARTUP PROBLEM:", err.message || err))

app.use('/', Routes);

app.listen(PORT, () => {
    console.log(`Server started at port no. ${PORT}`)
})
