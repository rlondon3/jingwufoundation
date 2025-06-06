import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import AdminPage from './pages/AdminPage';
import StudentPage from './pages/StudentPage';
import CoursesPage from './pages/CoursesPage';
import CoursePage from './pages/CoursePage';
import AdminCommunityPage from './pages/community/AdminCommunityPage';
import StudentCommunityPage from './pages/community/StudentCommunityPage';
import AdminResourcesPage from './pages/resources/AdminResourcesPage';
import StudentResourcesPage from './pages/resources/StudentResourcesPage';
import MessagesPage from './pages/MessagesPage';
import SettingsPage from './pages/SettingsPage';
import LoginForm from './components/auth/LoginForm';
import AiSifu from './components/ai/AiSifu';
import LandingPage from './pages/LandingPage';
import { MessageProvider } from './contexts/MessageContext';

function App() {
	const [user, setUser] = useState<any>(() => {
		const savedUser = sessionStorage.getItem('user');
		return savedUser ? JSON.parse(savedUser) : null;
	});
	const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

	useEffect(() => {
		if (user) {
			sessionStorage.setItem('user', JSON.stringify(user));
		} else {
			sessionStorage.removeItem('user');
		}
	}, [user]);

	const handleLogin = (userData: any) => {
		setUser(userData);
	};

	const handleLogout = () => {
		setUser(null);
		sessionStorage.removeItem('user');
		sessionStorage.removeItem('authToken');
	};

	const renderApp = () => {
		if (!user) {
			return <LoginForm onLogin={handleLogin} />;
		}

		return (
			<MessageProvider>
				<div className='min-h-screen bg-gray-50'>
					<Sidebar
						user={user}
						onLogout={handleLogout}
						currentPage={window.location.pathname.split('/')[1] || 'dashboard'}
						isCollapsed={isSidebarCollapsed}
					/>
					<Header
						user={user}
						onLogout={handleLogout}
						onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
						isSidebarCollapsed={isSidebarCollapsed}
					/>
					<main
						className={`transition-all duration-300 ${
							isSidebarCollapsed ? 'ml-20' : 'ml-64'
						} pt-16`}
					>
						<Routes>
							<Route
								path='/'
								element={user.isAdmin ? <AdminPage /> : <StudentPage />}
							/>
							<Route
								path='/courses'
								element={<CoursesPage />}
							/>
							<Route
								path='/course/:courseId'
								element={<CoursePage />}
							/>
							<Route
								path='/community'
								element={
									user.isAdmin ? (
										<AdminCommunityPage />
									) : (
										<StudentCommunityPage />
									)
								}
							/>
							<Route
								path='/messages'
								element={<MessagesPage />}
							/>
							<Route
								path='/resources'
								element={
									user.isAdmin ? (
										<AdminResourcesPage />
									) : (
										<StudentResourcesPage />
									)
								}
							/>
							<Route
								path='/settings'
								element={<SettingsPage />}
							/>
							<Route
								path='*'
								element={
									<Navigate
										to='/\'
										replace
									/>
								}
							/>
						</Routes>
					</main>
					{!user.isAdmin && <AiSifu />}
				</div>
			</MessageProvider>
		);
	};

	return (
		<BrowserRouter>
			<Routes>
				<Route
					path='/'
					element={<LandingPage />}
				/>
				<Route
					path='/app/*'
					element={renderApp()}
				/>
			</Routes>
		</BrowserRouter>
	);
}

export default App;
