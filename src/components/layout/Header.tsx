import React, { useState, useRef, useEffect } from 'react';
import { Bell, Search, LogOut, Settings, ChevronLeft, Menu, PlayCircle, MessageSquare } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMessages } from '../../contexts/MessageContext';
import { useAuth } from '../../contexts/AuthContext';
import resourceService, { Resource } from '../../services/resourceService';
import newsService, { NewsItem } from '../../services/newsService';
import courseService from '../../services/courseService';
import { playlistService, NewVideo } from '../../services/playlistService';
import type { Course } from '../../types';

interface HeaderProps {
	user: any;
	onLogout?: () => void;
	onToggleSidebar: () => void;
	isSidebarCollapsed: boolean;
	/** Phones: the button opens the slide-out menu */
	isMobile?: boolean;
}

interface SearchResult {
	id: string;
	title: string;
	type: 'course' | 'lesson' | 'resource' | 'news';
	url: string;
	description?: string;
	courseId?: string;
	lessonId?: string;
}

const Header = ({
	user,
	onLogout,
	onToggleSidebar,
	isMobile = false,
	isSidebarCollapsed,
}: HeaderProps) => {
	const [showDropdown, setShowDropdown] = useState(false);
	const [searchQuery, setSearchQuery] = useState('');
	const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
	const [showResults, setShowResults] = useState(false);
	const [selectedIndex, setSelectedIndex] = useState(-1);
	const [newsData, setNewsData] = useState<NewsItem[]>([]);
	const [resourcesData, setResourcesData] = useState<Resource[]>([]);
	const [coursesData, setCoursesData] = useState<Course[]>([]);
	const [notificationDismissed, setNotificationDismissed] = useState(false);
	// The bell: new playlist videos (for students) plus unread messages
	const [newVideos, setNewVideos] = useState<{ count: number; videos: NewVideo[] }>({ count: 0, videos: [] });
	const [showBell, setShowBell] = useState(false);
	const bellRef = useRef<HTMLDivElement>(null);
	const dropdownRef = useRef<HTMLDivElement>(null);
	const searchRef = useRef<HTMLDivElement>(null);
	const navigate = useNavigate();
	const { pathname } = useLocation();
	const { unreadCount } = useMessages();
	const { user: authUser } = useAuth();
	const isStudent = !!authUser && !authUser.isAdmin;

	// Opening the bell clears its number (the list stays until it closes)
	const notificationCount = (notificationDismissed ? 0 : unreadCount) + (showBell ? 0 : newVideos.count);

	// New videos: checked on each page change and every few minutes (students only;
	// admins upload them). The bell keeps the list while it is open.
	useEffect(() => {
		if (!isStudent || showBell) return;
		let cancelled = false;
		const check = () =>
			playlistService
				.newVideos()
				.then((data) => !cancelled && setNewVideos(data))
				.catch(() => {});
		check();
		const timer = window.setInterval(check, 5 * 60 * 1000);
		return () => {
			cancelled = true;
			window.clearInterval(timer);
		};
	}, [isStudent, pathname, showBell]);

	const openBell = () => {
		const opening = !showBell;
		setShowBell(opening);
		if (!opening) {
			setNewVideos({ count: 0, videos: [] });
			return;
		}
		setNotificationDismissed(true);
		// Seen once the student has looked at the list
		if (newVideos.count > 0) playlistService.markVideosSeen().catch(() => {});
	};

	const closeBell = () => {
		setShowBell(false);
		setNewVideos({ count: 0, videos: [] });
	};

	// Load news, resources, and courses data on component mount
	useEffect(() => {
		const loadData = async () => {
			try {
				const [news, resources, courses] = await Promise.all([
					newsService.getAllNews(),
					resourceService.getResources(),
					courseService.getAllCourses()
				]);
				setNewsData(news);
				setResourcesData(resources);
				setCoursesData(courses);
			} catch (error) {
				console.error('Failed to load data for search:', error);
			}
		};
		loadData();
	}, []);

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (
				dropdownRef.current &&
				!dropdownRef.current.contains(event.target as Node)
			) {
				setShowDropdown(false);
			}
			if (
				searchRef.current &&
				!searchRef.current.contains(event.target as Node)
			) {
				setShowResults(false);
			}
			if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
				setShowBell((open) => {
					if (open) setNewVideos({ count: 0, videos: [] });
					return false;
				});
			}
		};

		document.addEventListener('mousedown', handleClickOutside);
		return () => document.removeEventListener('mousedown', handleClickOutside);
	}, []);

	useEffect(() => {
		if (searchQuery.trim()) {
			const query = searchQuery.toLowerCase();

			// Search courses
			const courseResults = coursesData
				.filter(
					(course) =>
						course.title.toLowerCase().includes(query) ||
						course.description.toLowerCase().includes(query)
				)
				.map((course) => ({
					id: course.id,
					title: course.title,
					type: 'course' as const,
					url: `/app/course/${course.id}`,
					description: course.description,
				}));

			// Search lessons within courses
			const lessonResults: SearchResult[] = [];
			coursesData.forEach((course) => {
				if (course.modules) {
					course.modules.forEach((module) => {
						if (module.lessons) {
							module.lessons.forEach((lesson) => {
								if (lesson.title.toLowerCase().includes(query)) {
									lessonResults.push({
										id: lesson.id,
										title: lesson.title,
										type: 'lesson' as const,
										url: `/app/course/${course.id}?lesson=${lesson.id}`,
										description: `${course.title} - ${module.title}`,
										courseId: course.id,
										lessonId: lesson.id,
									});
								}
							});
						}
					});
				}
			});

			// Search resources
			const resourceResults = resourcesData
				.filter(
					(resource) =>
						resource.title.toLowerCase().includes(query) ||
						(resource.content &&
							typeof resource.content === 'string' &&
							resource.content.toLowerCase().includes(query)) ||
						(resource.description &&
							resource.description.toLowerCase().includes(query))
				)
				.map((resource) => ({
					id: resource.id.toString(),
					title: resource.title,
					type: 'resource' as const,
					url: `/app/resources#${resource.id}`,
					description: resource.type === 'blog' ? resource.content : resource.description,
				}));

			// Search news
			const newsResults = newsData
				.filter(
					(news) =>
						news.title.toLowerCase().includes(query) ||
						news.description.toLowerCase().includes(query) ||
						news.body.toLowerCase().includes(query)
				)
				.map((news) => ({
					id: news.id.toString(),
					title: news.title,
					type: 'news' as const,
					url: `/app/news/${news.id}`,
					description: news.description,
				}));

			setSearchResults([...courseResults, ...lessonResults, ...resourceResults, ...newsResults]);
			setShowResults(true);
			setSelectedIndex(-1);
		} else {
			setSearchResults([]);
			setShowResults(false);
			setSelectedIndex(-1);
		}
	}, [searchQuery, newsData, resourcesData, coursesData]);

	// Reset notification dismissed state when new messages arrive
	useEffect(() => {
		if (unreadCount > 0 && notificationDismissed) {
			// Only reset if we have new messages since the user dismissed
			setNotificationDismissed(false);
		}
	}, [unreadCount]);

	const handleResultClick = async (result: SearchResult) => {
		setShowResults(false);
		setSearchQuery('');
		setSelectedIndex(-1);

		// Handle different result types with conditional routing
		if (result.type === 'course') {
			if (!authUser) {
				navigate('/app/courses');
				return;
			}

			// Check if user is enrolled in the course
			try {
				const isEnrolled = await courseService.checkUserEnrollment(
					authUser.id.toString(),
					result.id
				);

				if (isEnrolled) {
					// User is enrolled, take them to the course page
					navigate(`/app/course/${result.id}`);
				} else {
					// User is not enrolled, take them to courses page with course highlighted
					navigate(`/app/courses?highlight=${result.id}`);
				}
			} catch (error) {
				console.error('Error checking enrollment:', error);
				// Fallback to courses page
				navigate('/app/courses');
			}
		} else if (result.type === 'lesson') {
			if (!authUser || !result.courseId) {
				navigate('/app/courses');
				return;
			}

			// Check if user is enrolled in the course containing this lesson
			try {
				const isEnrolled = await courseService.checkUserEnrollment(
					authUser.id.toString(),
					result.courseId
				);

				if (isEnrolled) {
					// User is enrolled, take them to the course page with lesson opened
					navigate(`/app/course/${result.courseId}?lesson=${result.lessonId}`);
				} else {
					// User is not enrolled, take them to courses page with course highlighted
					navigate(`/app/courses?highlight=${result.courseId}`);
				}
			} catch (error) {
				console.error('Error checking enrollment:', error);
				// Fallback to courses page
				navigate('/app/courses');
			}
		} else {
			// For resources and news, navigate directly
			navigate(result.url);
		}
	};

	const handleKeyDown = (e: React.KeyboardEvent) => {
		if (!showResults) return;

		switch (e.key) {
			case 'ArrowDown':
				e.preventDefault();
				setSelectedIndex((prev) =>
					prev < searchResults.length - 1 ? prev + 1 : prev
				);
				break;
			case 'ArrowUp':
				e.preventDefault();
				setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
				break;
			case 'Enter':
				e.preventDefault();
				if (selectedIndex >= 0 && selectedIndex < searchResults.length) {
					handleResultClick(searchResults[selectedIndex]);
				}
				break;
			case 'Escape':
				setShowResults(false);
				setSelectedIndex(-1);
				break;
		}
	};

	return (
		<header
			className={`fixed top-0 right-0 left-0 ${
				isSidebarCollapsed ? 'md:left-20' : 'md:left-64'
			} h-16 bg-primary-800 text-white px-3 md:px-6 flex items-center justify-between gap-2 transition-all duration-300 z-50`}
		>
			<div className='flex items-center gap-2 md:gap-4 flex-1 min-w-0'>
				<button
					onClick={onToggleSidebar}
					className='text-white/80 hover:text-white transition-colors shrink-0'
					aria-label={isMobile ? 'Menu' : isSidebarCollapsed ? 'Expand the sidebar' : 'Collapse the sidebar'}
				>
					{isMobile ? (
						<Menu className='w-6 h-6' />
					) : (
						<ChevronLeft
							className={`w-6 h-6 transform transition-transform ${
								isSidebarCollapsed ? 'rotate-180' : ''
							}`}
						/>
					)}
				</button>
				<div
					className='relative flex-1 max-w-3xl'
					ref={searchRef}
				>
					<Search className='absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-primary-500' />
					<input
						type='text'
						value={searchQuery}
						onChange={(e) => setSearchQuery(e.target.value)}
						onKeyDown={handleKeyDown}
						placeholder={isMobile ? 'Search…' : 'Search courses, lessons, resources, or news...'}
						className='w-full pl-10 pr-4 py-2 rounded-lg border border-primary-600 bg-primary-700/50 text-white placeholder-primary-300 focus:outline-none focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
					/>

					{showResults && searchResults.length > 0 && (
						<div className='absolute top-full left-0 right-0 mt-2 bg-white rounded-lg shadow-lg border border-gray-200 max-h-96 overflow-y-auto z-50'>
							{searchResults.map((result, index) => (
								<button
									key={result.id}
									onClick={() => handleResultClick(result)}
									className={`w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-3 text-gray-900 ${
										index === selectedIndex ? 'bg-gray-50' : ''
									}`}
								>
									<div
										className={`w-2 h-2 rounded-full ${
											result.type === 'course'
												? 'bg-secondary-500'
												: result.type === 'lesson'
												? 'bg-purple-500'
												: result.type === 'resource'
												? 'bg-blue-500'
												: 'bg-green-500'
										}`}
									/>
									<div>
										<p className='font-medium'>{result.title}</p>
										<div className='flex items-center gap-2'>
											<span className='text-sm text-gray-500 capitalize'>
												{result.type === 'resource' ? 'publication' : result.type}
											</span>
											{result.description && (
												<p className='text-sm text-gray-500 truncate'>
													{result.description}
												</p>
											)}
										</div>
									</div>
								</button>
							))}
						</div>
					)}
				</div>
			</div>

			<div className='flex items-center gap-3 md:gap-4 shrink-0'>
				<div className='relative' ref={bellRef}>
					<button
						onClick={openBell}
						className='relative'
						aria-label={notificationCount > 0 ? `Notifications: ${notificationCount} new` : 'Notifications'}
						aria-expanded={showBell}
					>
						<Bell
							className={`w-6 h-6 text-white/80 hover:text-white transition-colors ${
								notificationCount > 0 ? 'animate-shake' : ''
							}`}
						/>
						{notificationCount > 0 && (
							<span className='absolute -top-1 -right-1 min-w-4 h-4 px-0.5 bg-secondary-500 rounded-full text-white text-xs flex items-center justify-center animate-pulse'>
								{notificationCount > 9 ? '9+' : notificationCount}
							</span>
						)}
					</button>

					{showBell && (
						<div className='absolute right-0 mt-3 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-lg shadow-lg border border-gray-200 z-50 overflow-hidden'>
							<p className='m-0 px-4 py-2.5 text-sm font-semibold text-gray-900 border-b border-gray-100'>Notifications</p>
							<ul className='list-none m-0 p-0 max-h-96 overflow-y-auto divide-y divide-gray-100'>
								{newVideos.videos.map((v) => (
									<li key={v.id}>
										<button
											type='button'
											onClick={() => {
												closeBell();
												navigate(`/app/playlist/${v.playlist_id}?video=${v.id}`);
											}}
											className='w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-gray-50'
										>
											<PlayCircle className='w-5 h-5 mt-0.5 shrink-0 text-secondary-600' />
											<span className='min-w-0'>
												<span className='block text-sm font-medium text-gray-900'>New video: {v.title}</span>
												<span className='block text-xs text-gray-500'>
													{v.playlist_title} ·{' '}
													{new Date(v.uploaded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
												</span>
											</span>
										</button>
									</li>
								))}
								{newVideos.count > newVideos.videos.length && (
									<li>
										<button
											type='button'
											onClick={() => {
												closeBell();
												navigate('/app');
											}}
											className='w-full px-4 py-2.5 text-left text-sm text-primary-700 hover:bg-gray-50'
										>
											and {newVideos.count - newVideos.videos.length} more new{' '}
											{newVideos.count - newVideos.videos.length === 1 ? 'video' : 'videos'} on your dashboard
										</button>
									</li>
								)}
								{unreadCount > 0 && (
									<li>
										<button
											type='button'
											onClick={() => {
												closeBell();
												navigate('/app/messages');
											}}
											className='w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50'
										>
											<MessageSquare className='w-5 h-5 shrink-0 text-primary-600' />
											<span className='text-sm text-gray-900'>
												{unreadCount} unread {unreadCount === 1 ? 'message' : 'messages'}
											</span>
										</button>
									</li>
								)}
								{newVideos.videos.length === 0 && unreadCount === 0 && (
									<li className='px-4 py-6 text-center text-sm text-gray-500'>You're all caught up.</li>
								)}
							</ul>
						</div>
					)}
				</div>

				<div
					className='relative'
					ref={dropdownRef}
				>
					<button
						onClick={() => setShowDropdown(!showDropdown)}
						className='flex items-center gap-3 group'
					>
						<div className='w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white transition-transform duration-300 group-hover:scale-110'>
							<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
								<path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
							</svg>
						</div>
						<div className='hidden sm:block transition-transform duration-300 group-hover:scale-105 origin-left'>
							<p className='text-sm font-medium'>{user.name}</p>
							<p className='text-xs text-primary-200'>
								{user.role === 'admin' ? 'Administrator' : user.belt}
							</p>
						</div>
					</button>

					{showDropdown && (
						<div className='absolute right-0 mt-2 w-48 bg-primary-50 rounded-lg shadow-lg border border-primary-200 py-1 z-50'>
							<Link
								to='/app/settings'
								className='flex items-center gap-2 px-3 py-2 text-primary-600 hover:text-primary-800'
								onClick={() => setShowDropdown(false)}
							>
								<Settings className='w-4 h-4' />
								Settings
							</Link>
							<button
								onClick={() => {
									setShowDropdown(false);
									onLogout?.();
								}}
								className='w-full flex items-center gap-2 px-3 py-2 text-primary-600 hover:text-primary-800'
							>
								<LogOut className='w-4 h-4' />
								Sign Out
							</button>
						</div>
					)}
				</div>
			</div>
		</header>
	);
};

export default Header;
