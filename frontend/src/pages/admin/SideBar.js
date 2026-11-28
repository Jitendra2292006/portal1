import * as React from 'react';
import { Divider, ListItemButton, ListItemIcon, ListItemText, ListSubheader } from '@mui/material';
import { Link, useLocation } from 'react-router-dom';

import HomeIcon from "@mui/icons-material/Home";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import AnnouncementOutlinedIcon from '@mui/icons-material/AnnouncementOutlined';
import ClassOutlinedIcon from '@mui/icons-material/ClassOutlined';
import SupervisorAccountOutlinedIcon from '@mui/icons-material/SupervisorAccountOutlined';
import ReportIcon from '@mui/icons-material/Report';
import AssignmentIcon from '@mui/icons-material/Assignment';
import VpnKeyIcon from '@mui/icons-material/VpnKey';
import GradeIcon from '@mui/icons-material/Grade';
import UpdateIcon from '@mui/icons-material/Update';
import HistoryEduIcon from '@mui/icons-material/HistoryEdu';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';

const SideBar = () => {
    const location = useLocation();
    return (
        <>
            <React.Fragment>
                <ListItemButton component={Link} to="/">
                    <ListItemIcon>
                        <HomeIcon color={location.pathname === ("/" || "/Admin/dashboard") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="Home" />
                </ListItemButton>
                <ListItemButton component={Link} to="/Admin/classes">
                    <ListItemIcon>
                        <ClassOutlinedIcon color={location.pathname.startsWith('/Admin/classes') ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="Years" />
                </ListItemButton>
                <ListItemButton component={Link} to="/Admin/subjects">
                    <ListItemIcon>
                        <AssignmentIcon color={location.pathname.startsWith("/Admin/subjects") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="Subjects" />
                </ListItemButton>
                <ListItemButton component={Link} to="/Admin/teachers">
                    <ListItemIcon>
                        <SupervisorAccountOutlinedIcon color={location.pathname.startsWith("/Admin/teachers") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="Faculty" />
                </ListItemButton>
                <ListItemButton component={Link} to="/Admin/students">
                    <ListItemIcon>
                        <PersonOutlineIcon color={location.pathname.startsWith("/Admin/students") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="Students" />
                </ListItemButton>
                <ListItemButton component={Link} to="/Admin/attendance">
                    <ListItemIcon>
                        <FactCheckOutlinedIcon color={location.pathname.startsWith("/Admin/attendance") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="Attendance" />
                </ListItemButton>
                <ListItemButton component={Link} to="/Admin/internalmarks">
                    <ListItemIcon>
                        <GradeIcon color={location.pathname.startsWith("/Admin/internalmarks") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="Internal Marks" />
                </ListItemButton>
                <ListItemButton component={Link} to="/Admin/notices">
                    <ListItemIcon>
                        <AnnouncementOutlinedIcon color={location.pathname.startsWith("/Admin/notices") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="Notices" />
                </ListItemButton>
                <ListItemButton component={Link} to="/Admin/complains">
                    <ListItemIcon>
                        <ReportIcon color={location.pathname.startsWith("/Admin/complains") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="Help & Complaints" />
                </ListItemButton>
            </React.Fragment>
            <Divider sx={{ my: 1 }} />
            <React.Fragment>
                <ListSubheader component="div" inset>
                    User
                </ListSubheader>
                <ListItemButton component={Link} to="/Admin/studentlist">
                    <ListItemIcon>
                        <VpnKeyIcon color={location.pathname.startsWith("/Admin/studentlist") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="Student List" />
                </ListItemButton>
                <ListItemButton component={Link} to="/Admin/facultylist">
                    <ListItemIcon>
                        <VpnKeyIcon color={location.pathname.startsWith("/Admin/facultylist") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="Faculty List" />
                </ListItemButton>
                <ListItemButton component={Link} to="/Admin/newsession">
                    <ListItemIcon>
                        <UpdateIcon color={location.pathname.startsWith("/Admin/newsession") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="New Session" />
                </ListItemButton>
                <ListItemButton component={Link} to="/Admin/passedout">
                    <ListItemIcon>
                        <HistoryEduIcon color={location.pathname.startsWith("/Admin/passedout") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="Passed Out" />
                </ListItemButton>
                <ListItemButton component={Link} to="/Admin/profile">
                    <ListItemIcon>
                        <AccountCircleOutlinedIcon color={location.pathname.startsWith("/Admin/profile") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="Profile" />
                </ListItemButton>
                <ListItemButton component={Link} to="/logout">
                    <ListItemIcon>
                        <ExitToAppIcon color={location.pathname.startsWith("/logout") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="Logout" />
                </ListItemButton>
            </React.Fragment>
        </>
    )
}

export default SideBar
