import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './hooks/AuthContext'
import { MainLayout } from './layouts/MainLayout'
import { DashboardLayout } from './layouts/DashboardLayout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { RoleGuard } from './components/RoleGuard'
import {
  adminSidebarItems,
  businessSidebarItems,
  studentSidebarItems,
  universitySidebarItems,
} from './components/Sidebar'
import { Landing } from './pages/Landing'
import { Login } from './pages/Login'
import { Register } from './pages/Register'
import { Projects } from './pages/Projects'
import { ProjectDetail } from './pages/ProjectDetail'
import { StudentDashboard } from './pages/StudentDashboard'
import { BusinessDashboard } from './pages/BusinessDashboard'
import { AdminDashboard } from './pages/AdminDashboard'
import { UniversityDashboard } from './pages/UniversityDashboard'
import { StudentProfilePage } from './pages/StudentProfilePage'
import { BusinessProfilePage } from './pages/BusinessProfilePage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Landing />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<ProjectDetail />} />
            <Route path="/profile/student/:id" element={<StudentProfilePage />} />
            <Route path="/profile/business/:id" element={<BusinessProfilePage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>

          <Route
            path="/dashboard/student"
            element={
              <ProtectedRoute>
                <RoleGuard allow="student">
                  <DashboardLayout sidebarItems={studentSidebarItems} />
                </RoleGuard>
              </ProtectedRoute>
            }
          >
            <Route index element={<StudentDashboard />} />
          </Route>

          <Route
            path="/dashboard/business"
            element={
              <ProtectedRoute>
                <RoleGuard allow="business">
                  <DashboardLayout sidebarItems={businessSidebarItems} />
                </RoleGuard>
              </ProtectedRoute>
            }
          >
            <Route index element={<BusinessDashboard />} />
          </Route>

          <Route
            path="/dashboard/admin"
            element={
              <ProtectedRoute>
                <RoleGuard allow="admin">
                  <DashboardLayout sidebarItems={adminSidebarItems} />
                </RoleGuard>
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
          </Route>

          <Route
            path="/dashboard/university"
            element={
              <ProtectedRoute>
                <RoleGuard allow="university">
                  <DashboardLayout sidebarItems={universitySidebarItems} />
                </RoleGuard>
              </ProtectedRoute>
            }
          >
            <Route index element={<UniversityDashboard />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
