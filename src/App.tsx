import React, { useState } from 'react';
import {
	BrowserRouter,
	Routes,
	Route,
	Navigate,
	Outlet,
} from 'react-router-dom';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import AdminPage from './pages/AdminPage';
import StudentPage from './pages/StudentPage';
import CoursesPage from './pages/CoursesPage';
import SeriesPage from './pages/SeriesPage';
import CoursePage from './pages/CoursePage';
import AdminCommunityPage from './pages/community/AdminCommunityPage';
import StudentCommunityPage from './pages/community/StudentCommunityPage';
import AdminResourcesPage from './pages/resources/AdminResourcesPage';
import StudentResourcesPage from './pages/resources/StudentResourcesPage';
import MessagesPage from './pages/MessagesPage';
import SettingsPage from './pages/SettingsPage';
import SifuNotesPage from './pages/SifuNotesPage';
import SupportPage from './pages/SupportPage';
import NewsPage from './pages/NewsPage';
import LoginPage from './pages/LoginPage';
import LandingPage from './pages/LandingPage';
import PaymentSuccessPage from './pages/PaymentSuccessPage';
import PaymentFailedPage from './pages/PaymentFailedPage';
import WorkshopsPage from './pages/WorkshopsPage';
import ClassesPage from './pages/ClassesPage';
import AboutPage from './pages/AboutPage';
import BlogPage from './pages/BlogPage';
import BlogPostPage from './pages/BlogPostPage';
import AdminBlogPage from './pages/AdminBlogPage';
import { MessageProvider } from './contexts/MessageContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ReviewProvider } from './contexts/ReviewContext';
import { ToastProvider } from './contexts/ToastContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import TermsOfServiceGuard from './components/auth/TermsOfServiceGuard';

// Dashboard component that renders the appropriate dashboard based on user role
const Dashboard = () => {
	const { user } = useAuth();
	return user?.isAdmin ? <AdminPage /> : <StudentPage />;
};

// Component that renders the appropriate community page based on user role
const CommunityPage = () => {
	const { user } = useAuth();
	return user?.isAdmin ? <AdminCommunityPage /> : <StudentCommunityPage />;
};

// Component that renders the appropriate resources page based on user role
const ResourcesPage = () => {
	const { user } = useAuth();
	return user?.isAdmin ? <AdminResourcesPage /> : <StudentResourcesPage />;
};

// AppLayout component that contains the common layout elements
const AppLayout = () => {
	const { user, logout } = useAuth();
	const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

	if (!user) {
		return null; // This should never happen due to ProtectedRoute
	}

	return (
		<ReviewProvider>
			<MessageProvider>
				<TermsOfServiceGuard>
					<div className='min-h-screen bg-gray-50'>
						<Sidebar
							user={user}
							onLogout={logout}
							currentPage={window.location.pathname.split('/')[2] || 'dashboard'}
							isCollapsed={isSidebarCollapsed}
						/>
						<Header
							user={user}
							onLogout={logout}
							onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
							isSidebarCollapsed={isSidebarCollapsed}
						/>
						<main
							className={`transition-all duration-300 ${
								isSidebarCollapsed ? 'ml-20' : 'ml-64'
							} pt-16`}
						>
							{/* Render the matched route component */}
							<Outlet />
						</main>
					</div>
				</TermsOfServiceGuard>
			</MessageProvider>
		</ReviewProvider>
	);
};

function App() {
	return (
		<BrowserRouter>
			<AuthProvider>
				<ToastProvider>
					<Routes>
					{/* Public route - no auth needed */}
					<Route
						path='/'
						element={<LandingPage />}
					/>

					{/* Login route */}
					<Route
						path='/app/login'
						element={<LoginPage />}
					/>

					{/* Payment routes - public routes */}
					<Route
						path='/payment/success'
						element={<PaymentSuccessPage />}
					/>
					<Route
						path='/payment/failed'
						element={<PaymentFailedPage />}
					/>

					{/* Workshops route - public route */}
					<Route
						path='/workshops'
						element={<WorkshopsPage />}
					/>

					{/* Classes route - public route */}
					<Route
						path='/classes'
						element={<ClassesPage />}
					/>

					{/* About route - public route */}
					<Route
						path='/about'
						element={<AboutPage />}
					/>

					{/* Blog routes - public routes */}
					<Route
						path='/blog'
						element={<BlogPage />}
					/>
					<Route
						path='/blog/:slug'
						element={<BlogPostPage />}
					/>

					{/* App routes - require authentication */}
					<Route
						path='/app'
						element={<ProtectedRoute />}
					>
						<Route element={<AppLayout />}>
							<Route
								index
								element={<Dashboard />}
							/>
							<Route
								path='courses'
								element={<CoursesPage />}
							/>
							<Route
								path='series'
								element={<SeriesPage />}
							/>
							<Route
								path='course/:courseId'
								element={<CoursePage />}
							/>
							<Route
								path='community'
								element={<CommunityPage />}
							/>
							<Route
								path='messages'
								element={<MessagesPage />}
							/>
							<Route
								path='resources'
								element={<ResourcesPage />}
							/>
							<Route
								path='sifu-notes'
								element={<SifuNotesPage />}
							/>
							<Route
								path='support'
								element={<SupportPage />}
							/>
							<Route
								path='settings'
								element={<SettingsPage />}
							/>
							<Route
								path='news/:id'
								element={<NewsPage />}
							/>
							<Route
								path='blog'
								element={<AdminBlogPage />}
							/>
						</Route>
					</Route>

					{/* Admin-only routes */}
					<Route
						path='/app/admin'
						element={<ProtectedRoute requireAdmin={true} />}
					>
						<Route element={<AppLayout />}>
							<Route
								index
								element={<Dashboard />}
							/>
							{/* Other admin-specific routes can go here */}
						</Route>
					</Route>

					{/* Fallback redirect */}
					<Route
						path='*'
						element={
							<Navigate
								to='/'
								replace
							/>
						}
					/>
					</Routes>
				</ToastProvider>
			</AuthProvider>
		</BrowserRouter>
	);
}

export default App;
