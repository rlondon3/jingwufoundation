import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import LoginForm from './components/auth/LoginForm';
import StudentPage from './pages/StudentPage';
import AdminPage from './pages/AdminPage';
import CoursesPage from './pages/CoursesPage';
import CoursePage from './pages/CoursePage';
import LessonPage from './pages/LessonPage';
import MessagesPage from './pages/MessagesPage';
import SettingsPage from './pages/SettingsPage';
import { StudentCommunityPage, AdminCommunityPage } from './pages/community';
import { StudentResourcesPage, AdminResourcesPage } from './pages/resources';
import { MessageProvider } from './contexts/MessageContext';
import { ThemeProvider } from './contexts/ThemeContext';
import AiSifu from './components/ai/AiSifu';

const App = () => {
  const [user, setUser] = React.useState(() => {
    const savedUser = sessionStorage.getItem('user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const handleLogin = (userData: any) => {
    setUser(userData);
    sessionStorage.setItem('user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    sessionStorage.removeItem('user');
  };

  if (!user) {
    return <LoginForm onLogin={handleLogin} />;
  }

  return (
    <ThemeProvider>
      <MessageProvider>
        <Router>
          <Routes>
            <Route path="/" element={user.isAdmin ? <AdminPage /> : <StudentPage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/course/:courseId" element={<CoursePage />} />
            <Route path="/lesson/:lessonId" element={<LessonPage />} />
            <Route path="/messages" element={<MessagesPage />} />
            <Route 
              path="/community" 
              element={user.isAdmin ? <AdminCommunityPage /> : <StudentCommunityPage />} 
            />
            <Route 
              path="/resources" 
              element={user.isAdmin ? <AdminResourcesPage /> : <StudentResourcesPage />} 
            />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
          <AiSifu />
        </Router>
      </MessageProvider>
    </ThemeProvider>
  );
};

export default App;