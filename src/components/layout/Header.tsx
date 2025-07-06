import React, { useState, useRef, useEffect } from 'react';
import { Bell, Search, LogOut, Settings, ChevronLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useMessages } from '../../contexts/MessageContext';
import { useAuth } from '../../contexts/AuthContext';
import resourceService, { Resource } from '../../services/resourceService';
import newsService, { NewsItem } from '../../services/newsService';
import courseService from '../../services/courseService';
import type { Course } from '../../types';

interface HeaderProps {
	user: any;
	onLogout?: () => void;
	onToggleSidebar: () => void;
	isSidebarCollapsed: boolean;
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
	const dropdownRef = useRef<HTMLDivElement>(null);
	const searchRef = useRef<HTMLDivElement>(null);
	const navigate = useNavigate();
	const { unreadCount } = useMessages();
	const { user: authUser } = useAuth();

	const notificationCount = notificationDismissed ? 0 : unreadCount;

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
			className={`fixed top-0 right-0 ${
				isSidebarCollapsed ? 'left-20' : 'left-64'
			} h-16 bg-primary-800 text-white px-6 flex items-center justify-between transition-all duration-300 z-50`}
		>
			<div className='flex items-center gap-4 flex-1'>
				<button
					onClick={onToggleSidebar}
					className='text-white/80 hover:text-white transition-colors'
				>
					<ChevronLeft
						className={`w-6 h-6 transform transition-transform ${
							isSidebarCollapsed ? 'rotate-180' : ''
						}`}
					/>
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
						placeholder='Search courses, lessons, resources, or news...'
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
												{result.type}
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

			<div className='flex items-center gap-4'>
				<button
					onClick={() => setNotificationDismissed(true)}
					className='relative'
				>
					<Bell
						className={`w-6 h-6 text-white/80 hover:text-white transition-colors ${
							notificationCount > 0 ? 'animate-shake' : ''
						}`}
					/>
					{notificationCount > 0 && (
						<span className='absolute -top-1 -right-1 w-4 h-4 bg-secondary-500 rounded-full text-white text-xs flex items-center justify-center animate-pulse'>
							{notificationCount}
						</span>
					)}
				</button>

				<div
					className='relative'
					ref={dropdownRef}
				>
					<button
						onClick={() => setShowDropdown(!showDropdown)}
						className='flex items-center gap-3 group'
					>
						{user.avatar ? (
							<img
								src={user.avatar}
								alt={`${user.name}'s avatar`}
								className='w-8 h-8 rounded-full object-cover transition-transform duration-300 group-hover:scale-110'
							/>
						) : (
							<div className='w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white transition-transform duration-300 group-hover:scale-110'>
								<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
									<path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
								</svg>
							</div>
						)}
						<div className='transition-transform duration-300 group-hover:scale-105 origin-left'>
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
