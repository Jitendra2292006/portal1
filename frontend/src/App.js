import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useParams } from "react-router-dom";
import { useSelector } from 'react-redux';
import Homepage from './pages/Homepage';
import AdminDashboard from './pages/admin/AdminDashboard';
import StudentDashboard from './pages/student/StudentDashboard';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import LoginPage from './pages/LoginPage';
import ChooseUser from './pages/ChooseUser';
import SignupPage from './pages/SignupPage';
import ServerBanner from './components/ServerBanner';
import SuperAdminDashboard from './pages/superadmin/SuperAdminDashboard';
import { ForgotPassword, ResetPassword } from './pages/ForgotPassword';

const ResetRoute = () => {
  const { role, token } = useParams();
  return ['Admin', 'Student', 'Teacher'].includes(role) ? <ResetPassword role={role} token={token} /> : <Navigate to="/" />;
};

const App = () => {
  const { currentRole } = useSelector(state => state.user);

  return (
    <Router>
      <ServerBanner />
      {currentRole === null &&
        <Routes>
          <Route path="/" element={<Homepage />} />
          <Route path="/choose" element={<ChooseUser />} />

          <Route path="/Adminlogin" element={<LoginPage role="Admin" />} />
          <Route path="/Studentlogin" element={<LoginPage role="Student" />} />
          <Route path="/Teacherlogin" element={<LoginPage role="Teacher" />} />
          <Route path="/SuperAdminlogin" element={<LoginPage role="SuperAdmin" />} />

          <Route path="/Studentforgot" element={<ForgotPassword role="Student" />} />
          <Route path="/Teacherforgot" element={<ForgotPassword role="Teacher" />} />
          <Route path="/reset-password/:role/:token" element={<ResetRoute />} />

          <Route path="/Studentsignup" element={<SignupPage role="Student" />} />
          <Route path="/Teachersignup" element={<SignupPage role="Teacher" />} />

          <Route path='*' element={<Navigate to="/" />} />
        </Routes>}

      {currentRole === "Admin" &&
        <>
          <AdminDashboard />
        </>
      }

      {currentRole === "Student" &&
        <>
          <StudentDashboard />
        </>
      }

      {currentRole === "SuperAdmin" &&
        <>
          <SuperAdminDashboard />
        </>
      }

      {currentRole === "Teacher" &&
        <>
          <TeacherDashboard />
        </>
      }
    </Router>
  )
}

export default App