# BCA Portal - BTKIT Dwarahat

## 1. Fill the .env files

`backend/.env`
| Name | What to put |
|---|---|
| `MONGO_URL` | MongoDB Atlas / local connection string |
| `JWT_SECRET` | a long random text (32+ characters). Never share it |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `COLLEGE_NAME` | the BCA admin (HOD). Created automatically when the server starts |
| `SUPER_ADMIN_NAME`, `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD` | optional. Super admin who can create / disable admins |
| `FRONTEND_URL` | your frontend link (used in password-reset emails) |
| `UNIVERSITY_NAME`, `UNIVERSITY_URL` | the university portal button shown on the login page and home pages (default: SSJU Samarth) |
| `CORS_ORIGINS` | optional. Your frontend link(s), so only your site can call the API |
| `SMTP_*` | optional. Without it the reset link is printed in the server log |

Admin and super admin passwords change only by editing `.env` and restarting the server.
The server will not start if `MONGO_URL`, `JWT_SECRET`, `ADMIN_EMAIL` or `ADMIN_PASSWORD` is empty.

`frontend/.env`: `REACT_APP_BASE_URL` = backend link (no trailing slash).

On Render / Vercel add the same names under **Environment Variables** (`.env` is not uploaded to git).

## 2. Run
```
cd backend && npm install && npm run dev       # creates the admin from .env
npm run seed                                     # optional: BCA years + sample subjects (once)
cd ../frontend && npm install && npm start
```

## 3. Who can do what (roles)
| Level | Role | Created by |
|---|---|---|
| 1 | Super Admin | `.env` |
| 2 | Admin / HOD | `.env`, or the super admin |
| 3 | Faculty | signs up (must be in the Faculty List) |
| 4 | Student | signs up (must be in the Student List) |

Login page: Admin, Faculty, Student cards, and a small "Super Admin login" link at the bottom.
Smaller number = more power. Every API route checks the token and role.

## 4. Sign up and log in
- Admin > **Student List**: choose the year, then fill **"Roll numbers of this year start with"** (the part common to the whole year, for example `5240590060`) and how many **last digits** students type. Press "Save for this year". Then paste the students, one per line: either `7321, Neha Sharma` (just the last digits) or the full number. Copy from Excel works.
  The saved start is what students see in the drop-down at login and sign up.
- Admin > **Faculty List**: paste `name, email` lines.
- **Student sign up**: name + college roll number must match the list (year is filled from the list), then email, phone, address, percentages, optional university enrolment no., and a password.
- **Student login / sign up**: pick where the roll number starts from the drop-down (or "I will type the full number"), type the last digits, then the password. The last roll number is remembered on the device.
- **Faculty sign up / login**: the listed email, subjects, password.
- **Forgot password**: student = roll number + the email saved in the account; faculty = email. A reset link goes to that email. The admin password changes only in `.env`.
- One list entry = one account. If an account is deleted, the roll number / email is free again.
- The admin can correct a roll number / year / name: Students > View > "Fix name / roll number / year". Wrong entries in the list (not signed up yet) have a pencil icon.

## 5. Login protection
3 wrong passwords: a simple captcha ("7 + 3 = ?"). 5 wrong passwords: locked for 15 minutes.

## 6. Daily use
- **Take Attendance** (faculty / admin): choose the date (arrows for previous / next day), untick the absent, Save. Open any earlier date to correct it.
- **Assignments**: faculty give them, students see them (filter by subject).
- **Help & Complaint**: one page for students and faculty (Help / Complaint / Suggestion + "About"). The admin reads them in Help & Complaints, replies and marks them resolved.
- **Settings** (top-right menu): account, change password, how to use, install on phone.
- Profile photos for everyone. Admin can edit year names, subjects and a faculty's subjects.

## 6a. Internal marks (college)
Admin > **Internal Marks** and Faculty > **Internal Marks**: choose the subject, write what the test is **out of** (30, 70, 100 ... any number, or tap 10 / 20 / 30 / 50 / 70 / 100), then type the marks of every student and save. Marks cannot be more than the total. Empty boxes are skipped. Students see "25 / 30". The single-student "Add Internal Marks" button also has "Out of".

## 6b. New session and passed out
- Admin > **New Session**: moves every year to the next one (the last year becomes "Passed out"). For each student the attendance summary and internal marks of the finished year are saved in their records, then cleared. Cannot be undone.
- Passed out students keep their account (view only): Student > **My Records** shows the saved years, with **Download (CSV)** and **Print / Save as PDF**.
- Admin > **Passed Out** lists them. Marks are called "Internal marks (College)"; the university result stays on the university portal.

## 7. Deploy (about 15 minutes)

**A. Database (MongoDB Atlas, free)**
1. Create a free cluster, add a database user and allow network access `0.0.0.0/0`.
2. Copy the connection string (it looks like `mongodb+srv://user:password@cluster.../bca-portal`). This is `MONGO_URL`.

**B. Put the project on GitHub**
Upload the whole project folder (it must contain `backend`, `frontend` and `render.yaml`). Do not upload any `.env` file.

**C. Backend + frontend on Render (easiest)**
1. Render > New > **Blueprint** > pick your repository. It reads `render.yaml` and creates both services.
2. Open the backend service > Environment and fill: `MONGO_URL`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `COLLEGE_NAME` (`JWT_SECRET` is generated for you; add `SUPER_ADMIN_*` if you want a super admin).
3. Copy the backend link (for example `https://bca-portal-api.onrender.com`).
4. Open the frontend service > Environment: set `REACT_APP_BASE_URL` to that backend link (no trailing slash). Redeploy it.
5. Copy the frontend link. In the backend Environment set `FRONTEND_URL` (and `CORS_ORIGINS`) to it, then redeploy the backend.
6. Open the frontend link and log in as Admin.

(You can use Vercel for the frontend instead: root `frontend`, build `npm run build`, output `build`, variable `REACT_APP_BASE_URL`.)

**D. Optional once:** `npm run seed` on your laptop (with the same `MONGO_URL` in `backend/.env`) adds the BCA years and sample subjects.

Note: Render's free backend sleeps after a while, so the first request can take about a minute. The app wakes it as soon as it opens and shows a message if it cannot be reached.

**Phone shows "Network error"?** `REACT_APP_BASE_URL` must be the live **https** backend link, never `localhost` (on a phone, localhost is the phone itself). After changing it, deploy the frontend again. If you set `CORS_ORIGINS`, it must be exactly your frontend link.
**Install on the phone:** Android Chrome: Settings > Install app (or the browser menu). iPhone Safari: Share > Add to Home Screen. Only works on the deployed https link.
