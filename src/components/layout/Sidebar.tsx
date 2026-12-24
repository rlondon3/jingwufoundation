import React from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
	Home,
	BookOpen,
	Users,
	FileText,
	LogOut,
	MessageSquare,
	Bot,
	HelpCircle,
	PlayCircle,
	PenTool,
	Clapperboard, ListVideo, ScrollText, Newspaper, Crown, MessageSquareHeart, Landmark,
} from 'lucide-react';
import { useMessages } from '../../contexts/MessageContext';
import { useBadge } from '../../contexts/BadgeContext';
import { useMembership } from '../membership/MembershipPanel';
import { AI_SIFU_ENABLED } from '../../constants/features';

interface SidebarProps {
	user: any;
	onLogout: () => void;
	currentPage: string;
	isCollapsed: boolean;
	/** Phones: the slide-out menu is open */
	mobileOpen?: boolean;
}

const Sidebar = ({
	user,
	onLogout,
	isCollapsed,
	mobileOpen = false,
}: SidebarProps) => {
	const { unreadCount } = useMessages();
	const { sifuNotesUnreadCount, refreshSifuNotesBadge } = useBadge();
	const location = useLocation();
	const [searchParams] = useSearchParams();
	// Series Pass item: once the Pass is open to join, or for a member who has one
	const { info: pass } = useMembership();
	const showPass = !user?.isAdmin && !!(pass?.available || pass?.yearly_available || pass?.membership?.has_access);

	return (
		<aside
			className={`fixed left-0 top-0 h-screen bg-primary-50 border-r border-primary-200 p-4 transition-all duration-300 z-[60] md:z-auto overflow-y-auto md:translate-x-0 ${
				mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
			} ${isCollapsed ? 'w-20' : 'w-64'}`}
		>
			<div className={`mb-8 ${isCollapsed ? 'text-center' : ''}`}>
				{!isCollapsed && (
					<h1 className='text-xl font-bold text-primary-800'>
						{/* Leaves the e-learning for the public home page */}
						<Link to='/' className='hover:text-primary-600 transition-colors' title='Go to the home page'>
							Jing Wu Method Online
						</Link>
					</h1>
				)}
			</div>

			<nav className='space-y-1'>
				<NavItem
					to='/app'
					icon={<Home />}
					label='Dashboard'
					active={location.pathname === '/'}
					isCollapsed={isCollapsed}
				/>
				<NavItem
					to='/app/courses'
					icon={<BookOpen />}
					label='Courses'
					active={
						location.pathname === '/app/courses' ||
						(location.pathname.startsWith('/app/course/') && searchParams.get('from') !== 'series')
					}
					isCollapsed={isCollapsed}
				/>
				<NavItem
					to='/app/series'
					icon={<PlayCircle />}
					label='Series'
					active={
						location.pathname === '/app/series' ||
						(location.pathname.startsWith('/app/course/') && searchParams.get('from') === 'series')
					}
					isCollapsed={isCollapsed}
				/>
				<NavItem
					to='/app/community'
					icon={<Users />}
					label='Community'
					active={location.pathname === '/app/community'}
					isCollapsed={isCollapsed}
				/>
				<NavItem
					to='/app/messages'
					icon={<MessageSquare />}
					label='Messages'
					active={location.pathname === '/app/messages'}
					badge={unreadCount > 0 ? unreadCount : undefined}
					isCollapsed={isCollapsed}
				/>
				{/* Members' article library; admins open it from their Articles page */}
				{!user?.isAdmin && (
					<NavItem
						to='/app/articles'
						icon={<Newspaper />}
						label='Articles'
						active={location.pathname.startsWith('/app/articles')}
						isCollapsed={isCollapsed}
					/>
				)}
				{showPass && (
					<NavItem
						to='/app/series-pass'
						icon={<Crown />}
						label='Series Pass'
						active={location.pathname === '/app/series-pass'}
						isCollapsed={isCollapsed}
					/>
				)}
				<NavItem
					to='/app/resources'
					icon={<FileText />}
					label='Publications'
					active={location.pathname === '/app/resources'}
					isCollapsed={isCollapsed}
				/>
				{AI_SIFU_ENABLED && (
					<NavItem
						to='/app/sifu-notes'
						icon={<Bot />}
						label="Sifu's Notes"
						active={location.pathname === '/app/sifu-notes'}
						badge={sifuNotesUnreadCount > 0 ? sifuNotesUnreadCount : undefined}
						isCollapsed={isCollapsed}
						onClick={async () => {
							// Mark all Sifu notes as read when sidebar is clicked
							if (sifuNotesUnreadCount > 0) {
								try {
									const token = localStorage.getItem('authToken');
									if (token) {
										await fetch(
											`${import.meta.env.VITE_API_BASE_URL}/users/${user?.id}/sifu-notes/mark-all-read`,
											{
												method: 'PUT',
												headers: {
													'Authorization': `Bearer ${token}`,
													'Content-Type': 'application/json',
												},
											}
										);
										// Refresh badge after marking as read
										await refreshSifuNotesBadge();
									}
								} catch (error) {
									console.error('Failed to mark Sifu notes as read:', error);
								}
							}
						}}
					/>
				)}
				{user?.isAdmin && (
					<NavItem
						to='/app/admin/blog'
						icon={<PenTool />}
						label='Articles'
						active={
							location.pathname === '/app/admin/blog' ||
							location.pathname.startsWith('/app/admin/blog/')
						}
						isCollapsed={isCollapsed}
					/>
				)}
				{user?.isAdmin && (
					<NavItem
						to='/app/admin/media'
						icon={<Clapperboard />}
						label='Media'
						active={
							location.pathname === '/app/admin/media' ||
							location.pathname.startsWith('/app/admin/media/')
						}
						isCollapsed={isCollapsed}
					/>
				)}
				{user?.isAdmin && (
					<NavItem
						to='/app/admin/playlists'
						icon={<ListVideo />}
						label='Playlists'
						active={location.pathname.startsWith('/app/admin/playlists')}
						isCollapsed={isCollapsed}
					/>
				)}
				{user?.isAdmin && (
					<NavItem
						to='/app/admin/syllabi'
						icon={<ScrollText />}
						label='Syllabus'
						active={location.pathname.startsWith('/app/admin/syllabi')}
						isCollapsed={isCollapsed}
					/>
				)}
				{user?.isAdmin && (
					<NavItem
						to='/app/admin/feedback'
						icon={<MessageSquareHeart />}
						label='Feedback'
						active={location.pathname.startsWith('/app/admin/feedback')}
						isCollapsed={isCollapsed}
					/>
				)}
				{user?.isAdmin && (
					// The disciples' page (/disciples): shared items, syllabi, lineage cards
					<NavItem
						to='/disciples'
						icon={<Landmark />}
						label='Disciples'
						active={false}
						isCollapsed={isCollapsed}
					/>
				)}
			</nav>

			<div
				className={`absolute bottom-4 w-full left-0 px-4 space-y-2 ${
					isCollapsed ? 'text-center' : ''
				}`}
			>
				<Link
					to='/app/support'
					className={`flex items-center gap-2 text-primary-600 hover:text-primary-800 ${
						isCollapsed ? 'justify-center w-full' : ''
					}`}
				>
					<HelpCircle className='w-5 h-5' />
					{!isCollapsed && <span>Support</span>}
				</Link>
				<button
					onClick={onLogout}
					className={`flex items-center gap-2 text-primary-600 hover:text-primary-800 ${
						isCollapsed ? 'justify-center w-full' : ''
					}`}
				>
					<LogOut className='w-5 h-5' />
					{!isCollapsed && <span>Sign Out</span>}
				</button>
			</div>
		</aside>
	);
};

interface NavItemProps {
	icon: React.ReactElement;
	label: string;
	active?: boolean;
	to: string;
	badge?: number;
	isCollapsed: boolean;
	onClick?: () => Promise<void> | void;
}

const NavItem = ({
	icon,
	label,
	active = false,
	to,
	badge,
	isCollapsed,
	onClick,
}: NavItemProps) => {
	return (
		<Link
			to={to}
			onClick={onClick}
			className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors relative ${
				active
					? 'bg-primary-100 text-primary-800'
					: 'text-primary-600 hover:text-primary-800'
			} ${isCollapsed ? 'justify-center' : ''}`}
			title={isCollapsed ? label : undefined}
		>
			{React.cloneElement(icon, { className: 'w-5 h-5' })}
			{!isCollapsed && <span className='flex-1 text-left'>{label}</span>}
			{badge !== undefined && (
				<span className={`bg-secondary-500 text-white text-xs px-2 py-1 rounded-full ${
					isCollapsed ? 'absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center text-[10px]' : ''
				}`}>
					{badge}
				</span>
			)}
		</Link>
	);
};

export default Sidebar;
