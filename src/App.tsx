import LearningInterestPrompt from './components/common/LearningInterestPrompt';
import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation, useParams } from 'react-router-dom';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import AdminPage from './pages/AdminPage';
import StudentPage from './pages/StudentPage';
import CoursesPage from './pages/CoursesPage';
import PublicCoursePage from './pages/PublicCoursePage';
import CourseReviewsPage from './pages/CourseReviewsPage';
import SeriesPage from './pages/SeriesPage';
import MembershipWelcomePage from './pages/MembershipWelcomePage';
import CoursePage from './pages/CoursePage';
import PlaylistPlayerPage from './pages/PlaylistPlayerPage';
import AdminCommunityPage from './pages/community/AdminCommunityPage';
import StudentCommunityPage from './pages/community/StudentCommunityPage';
import AdminResourcesPage from './pages/resources/AdminResourcesPage';
import StudentResourcesPage from './pages/resources/StudentResourcesPage';
import MessagesPage from './pages/MessagesPage';
import SettingsPage from './pages/SettingsPage';
import SifuNotesPage from './pages/SifuNotesPage';
import { AI_SIFU_ENABLED } from './constants/features';
import SupportPage from './pages/SupportPage';
import NewsPage from './pages/NewsPage';
import LoginPage from './pages/LoginPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import AppArticlesPage from './pages/AppArticlesPage';
import SeriesPassPage from './pages/SeriesPassPage';
import LandingPage from './pages/LandingPage';
import PaymentSuccessPage from './pages/PaymentSuccessPage';
import PaymentFailedPage from './pages/PaymentFailedPage';
import DownloadSuccessPage from './pages/DownloadSuccessPage';
import ClassPaymentSuccessPage from './pages/ClassPaymentSuccessPage';
import WorkshopsPage from './pages/WorkshopsPage';
import ClassesPage from './pages/ClassesPage';
import ClassDocumentPage from './pages/ClassDocumentPage';
import AboutPage from './pages/AboutPage';
import BlogPage from './pages/BlogPage';
import BlogPostPage from './pages/BlogPostPage';
import AdminBlogPage from './pages/AdminBlogPage';
import AdminMediaPage from './pages/AdminMediaPage';
import AdminPlaylistsPage from './pages/AdminPlaylistsPage';
import AdminSyllabiPage from './pages/AdminSyllabiPage';
import AdminFeedbackPage from './pages/AdminFeedbackPage';
import MediaPage from './pages/MediaPage';
import LineagePage from './pages/LineagePage';
import LiYujiePage from './pages/LiYujiePage';
import SongShirongPage from './pages/SongShirongPage';
import RaphaelSmithPage from './pages/RaphaelSmithPage';
import PressArchivePage from './pages/PressArchivePage';
import CurriculumPage from './pages/CurriculumPage';
import ProtectedSyllabusPage from './pages/ProtectedSyllabusPage';
import DisciplesPage from './pages/DisciplesPage';
import DiscipleSyllabusPage from './pages/DiscipleSyllabusPage';
import ReaderFeedbackPage from './pages/ReaderFeedbackPage';
import ChenLineagePage from './pages/ChenLineagePage';
import ShopPage from './pages/ShopPage';
import ShopResourcePage from './pages/ShopResourcePage';
import PublicLayout from './components/layout/PublicLayout';
import ElearningPage from './pages/ElearningPage';
import { MessageProvider } from './contexts/MessageContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Heartbeat from './components/common/Heartbeat';
import { ReviewProvider } from './contexts/ReviewContext';
import { ToastProvider } from './contexts/ToastContext';
import { BadgeProvider } from './contexts/BadgeContext';
import { HelmetProvider } from 'react-helmet-async';
import ProtectedRoute from './components/auth/ProtectedRoute';
import TermsOfServiceGuard from './components/auth/TermsOfServiceGuard';
import RouteTracker from './components/analytics/RouteTracker';
import { initGA } from './utils/analytics';
import { publicationPath } from './seo/publications';

// /shop/resource/:id -> /publications/:slug (or :id)
const LegacyPublicationRedirect = () => {
	const { id } = useParams();
	return (
		<Navigate
			to={id ? publicationPath(id) : '/publications'}
			replace
		/>
	);
};

// /blog/:slug -> /articles/:slug
const LegacyArticleRedirect = () => {
	const { slug } = useParams();
	return (
		<Navigate
			to={`/articles/${slug ?? ''}`}
			replace
		/>
	);
};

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
	const location = useLocation();
	const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
	// Phones (under 768px, Tailwind's md): the sidebar is a slide-out menu
	const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 767px)').matches);
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	useEffect(() => {
		const mq = window.matchMedia('(max-width: 767px)');
		const update = () => setIsMobile(mq.matches);
		mq.addEventListener('change', update);
		return () => mq.removeEventListener('change', update);
	}, []);
	// Picking a page closes the menu
	useEffect(() => setMobileMenuOpen(false), [location.pathname]);

	// Auto-close sidebar when entering individual course or series pages (not listing pages)
	useEffect(() => {
		const path = location.pathname;
		// Only close for individual course pages (/app/course/123) and series pages (/app/series/123)
		// NOT for listing pages (/app/courses, /app/series)
		if (path.startsWith('/app/course/') && path !== '/app/course') {
			setIsSidebarCollapsed(true);
		}
		// Note: Series individual pages would be /app/series/123 if they exist
		// Currently series seems to redirect to course pages, so /app/course/ check covers it
	}, [location.pathname]);

	if (!user) {
		return null; // This should never happen due to ProtectedRoute
	}

	return (
		<ReviewProvider>
			<MessageProvider>
				<BadgeProvider>
					<TermsOfServiceGuard>
						<LearningInterestPrompt />
						<div className='min-h-screen bg-gray-50'>
							<Sidebar
								user={user}
								onLogout={logout}
								currentPage={
									window.location.pathname.split('/')[2] || 'dashboard'
								}
								isCollapsed={isSidebarCollapsed && !isMobile}
								mobileOpen={mobileMenuOpen}
							/>
							{isMobile && mobileMenuOpen && (
								<div
									className='fixed inset-0 z-[55] bg-black/40'
									onClick={() => setMobileMenuOpen(false)}
									aria-hidden='true'
								/>
							)}
							<Header
								user={user}
								onLogout={logout}
								onToggleSidebar={() =>
									isMobile ? setMobileMenuOpen(!mobileMenuOpen) : setIsSidebarCollapsed(!isSidebarCollapsed)
								}
								isSidebarCollapsed={isSidebarCollapsed}
								isMobile={isMobile}
							/>
							<main
								className={`transition-all duration-300 ${
									isSidebarCollapsed ? 'md:ml-20' : 'md:ml-64'
								} pt-16 min-w-0 overflow-x-clip`}
							>
								{/* Render the matched route component */}
								<Outlet />
							</main>
						</div>
					</TermsOfServiceGuard>
				</BadgeProvider>
			</MessageProvider>
		</ReviewProvider>
	);
};

function App() {
	// Initialize Google Analytics
	useEffect(() => {
		initGA();
	}, []);

	return (
		<HelmetProvider>
			<BrowserRouter>
				<RouteTracker />
				<AuthProvider>
					<Heartbeat />
					<ToastProvider>
						<Routes>
							{/* Landing page with its own built-in navigation/footer */}
							<Route
								path='/'
								element={<LandingPage />}
							/>

							{/* Other public routes with shared layout */}
							<Route
								path='/'
								element={<PublicLayout />}
							>
								<Route
									path='about'
									element={<AboutPage />}
								/>
								<Route
									path='lineage'
									element={<LineagePage />}
								/>
								<Route
									path='lineage/li-yujie'
									element={<LiYujiePage />}
								/>
								<Route
									path='lineage/song-shirong'
									element={<SongShirongPage />}
								/>
								<Route
									path='lineage/raphael-smith'
									element={<RaphaelSmithPage />}
								/>
								<Route
									path='lineage/raphael-smith/press'
									element={<PressArchivePage />}
								/>
								<Route
									path='curriculum'
									element={<CurriculumPage />}
								/>
								<Route
									path='curriculum/:stage'
									element={<ProtectedSyllabusPage />}
								/>
								<Route
									path='disciples'
									element={<DisciplesPage />}
								/>
								<Route
									path='disciples/syllabus/:stage'
									element={<DiscipleSyllabusPage />}
								/>
								<Route
									path='lineage/chen-taijiquan-practical-method'
									element={<ChenLineagePage />}
								/>
								<Route
									path='classes'
									element={<ClassesPage />}
								/>
								<Route
									path='elearning'
									element={<ElearningPage />}
								/>
								<Route
									path='classes/:id/syllabus'
									element={<ClassDocumentPage key='syllabus' kind='syllabus' />}
								/>
								<Route
									path='classes/:id/grading-rubric'
									element={<ClassDocumentPage key='grading-rubric' kind='grading-rubric' />}
								/>
								<Route
									path='courses/:id'
									element={<PublicCoursePage />}
								/>
								<Route
									path='courses/:id/reviews'
									element={<CourseReviewsPage />}
								/>
								<Route
									path='courses'
									element={
										<Navigate
											to='/classes#online-courses'
											replace
										/>
									}
								/>
								<Route
									path='workshops'
									element={<WorkshopsPage />}
								/>
								<Route
									path='publications'
									element={<ShopPage />}
								/>
								<Route
									path='publications/:id'
									element={<ShopResourcePage />}
								/>
								<Route
									path='reader-feedback/:token'
									element={<ReaderFeedbackPage />}
								/>
								{/* Old shop URLs (the server also 301s these) */}
								<Route
									path='shop'
									element={
										<Navigate
											to='/publications'
											replace
										/>
									}
								/>
								<Route
									path='shop/resource/:id'
									element={<LegacyPublicationRedirect />}
								/>
								<Route
									path='articles'
									element={<BlogPage />}
								/>
								{/* /media/12-title: the page with that video open, to share */}
								<Route
									path='media/:video?'
									element={<MediaPage />}
								/>
								<Route
									path='articles/:slug'
									element={<BlogPostPage />}
								/>
								{/* Old blog URLs (the server also 301s these) */}
								<Route
									path='blog'
									element={
										<Navigate
											to='/articles'
											replace
										/>
									}
								/>
								<Route
									path='blog/:slug'
									element={<LegacyArticleRedirect />}
								/>
							</Route>

							{/* Login route - no shared layout */}
							<Route
								path='/app/login'
								element={<LoginPage />}
							/>
							<Route
								path='/app/verify-email'
								element={<VerifyEmailPage />}
							/>
							<Route
								path='/app/reset-password'
								element={<ResetPasswordPage />}
							/>

							{/* Payment routes - no shared layout */}
							<Route
								path='/payment/success'
								element={<PaymentSuccessPage />}
							/>
							<Route
								path='/payment/failed'
								element={<PaymentFailedPage />}
							/>
							<Route
								path='/download-success'
								element={<DownloadSuccessPage />}
							/>
							<Route
								path='/class-payment-success'
								element={<ClassPaymentSuccessPage />}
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
										path='series-pass'
										element={<SeriesPassPage />}
									/>
									<Route
										path='membership/welcome'
										element={<MembershipWelcomePage />}
									/>
									<Route
										path='course/:courseId'
										element={<CoursePage />}
									/>
									<Route
										path='playlist/:playlistId'
										element={<PlaylistPlayerPage />}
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
										element={
											AI_SIFU_ENABLED ? <SifuNotesPage /> : <Navigate to='/app' replace />
										}
									/>
									<Route
										path='support'
										element={<SupportPage />}
									/>
									<Route
										path='settings'
										element={<SettingsPage />}
									/>
									{/* Articles inside the e-learning, including private ones */}
									<Route path='articles' element={<AppArticlesPage />} />
									<Route
										path='articles/:slug'
										element={<BlogPostPage members />}
									/>
									<Route
										path='news/:id'
										element={<NewsPage />}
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
									<Route
										path='blog'
										element={<AdminBlogPage />}
									/>
									<Route
										path='media'
										element={<AdminMediaPage />}
									/>
									<Route
										path='playlists'
										element={<AdminPlaylistsPage />}
									/>
									<Route
										path='syllabi'
										element={<AdminSyllabiPage />}
									/>
									<Route
										path='feedback'
										element={<AdminFeedbackPage />}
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
		</HelmetProvider>
	);
}

export default App;
