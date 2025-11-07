import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./components/Login";
import Layout from "./components/Layout";
import Dashboard from "./components/Dashboard";

import Projects from "./components/projects/Projects";
import ProjectDetail from "./components/projects/ProjectDetail";

import GradesPage from "./components/Grade";

import Logs from "./components/Logs";
import AssessmentPage from "./components/Assessment";
import UserPage from "./components/users/UserPage";
import NotificationList from "./components/Notification";
import Feedback from "./components/Feedback";
import ProjectSelectionStepper from "./components/Setup";

import ProfilePage from "./components/users/ProfilePage";

import ForgotPassword from "./components/ForgotPassword";
import ResetPassword from "./components/ResetPassword";

function AppRoutes() {
  const { user } = useAuth();
  const userId = String(user?.id ?? ""); // convert to string

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route
        path="/"
        element={
          <ProtectedRoute permission="analytics.read">
            <Layout>
              <Dashboard />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/setup"
        element={
          <ProtectedRoute permission="projects.read">
            <Layout>
              <ProjectSelectionStepper />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/projects"
        element={
          <ProtectedRoute permission="projects.read">
            <Layout>
              <Projects />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/projects/:id"
        element={
          <ProtectedRoute permission="projects.read">
            <Layout>
              <ProjectDetail />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/assessments"
        element={
          <ProtectedRoute permission="assessments.read">
            <Layout>
              <AssessmentPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/users"
        element={
          <ProtectedRoute permission="users.read">
            <Layout>
              <UserPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute permission="">
            <Layout>
              <ProfilePage />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/grades"
        element={
          <ProtectedRoute permission="grades.read">
            <Layout>
              <GradesPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/notifications"
        element={
          <ProtectedRoute permission="notifications.read">
            <Layout>
              <NotificationList userId={userId} />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/feedback"
        element={
          <ProtectedRoute permission="feedback.read">
            <Layout>
              <Feedback />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/logs"
        element={
          <ProtectedRoute permission="audit_logs.read">
            <Layout>
              <Logs />
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

export default App;
