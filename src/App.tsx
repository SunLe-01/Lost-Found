import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { ErrorBoundary } from './components/ErrorBoundary';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import UserManagement from './pages/UserManagement';
import InfoAudit from './pages/InfoAudit';
import SystemSettings from './pages/SystemSettings';
import Login from './pages/Login';
import UserLayout from './components/UserLayout';
import UserLogin from './pages/user/UserLogin';
import Home from './pages/user/Home';
import ItemDetail from './pages/user/ItemDetail';
import PostItem from './pages/user/PostItem';
import EditItem from './pages/user/EditItem';
import Profile from './pages/user/Profile';
import EditProfile from './pages/user/EditProfile';
import Favorites from './pages/user/Favorites';
import Notifications from './pages/user/Notifications';
import Messages from './pages/user/Messages';
import Help from './pages/user/Help';
import Announcements from './pages/user/Announcements';

export default function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
      <AuthProvider>
      <Routes>
        {/* 管理端 */}
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="audit" element={<InfoAudit />} />
          <Route path="settings" element={<SystemSettings />} />
        </Route>

        {/* 用户端 */}
        <Route path="/user/login" element={<UserLogin />} />
        <Route path="/user" element={<UserLayout />}>
          <Route index element={<Navigate to="/user/home" replace />} />
          <Route path="home" element={<Home />} />
          <Route path="item/:id" element={<ItemDetail />} />
          <Route path="item/:id/edit" element={<EditItem />} />
          <Route path="post" element={<PostItem />} />
          <Route path="profile" element={<Profile />} />
          <Route path="profile/edit" element={<EditProfile />} />
          <Route path="favorites" element={<Favorites />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="messages" element={<Messages />} />
          <Route path="help" element={<Help />} />
          <Route path="announcements" element={<Announcements />} />
        </Route>
      </Routes>
      </AuthProvider>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
