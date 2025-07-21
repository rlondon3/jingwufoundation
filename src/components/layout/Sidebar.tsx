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
} from 'lucide-react';
import { useMessages } from '../../contexts/MessageContext';

interface SidebarProps {
	user: any;
	onLogout: () => void;
	currentPage: string;
	isCollapsed: boolean;
}

const Sidebar = ({
	user,
	onLogout,
	currentPage,
	isCollapsed,
}: SidebarProps) => {
	const { unreadCount } = useMessages();
	const location = useLocation();
	const [searchParams] = useSearchParams();

	return (
		<aside
			className={`fixed left-0 top-0 h-screen bg-primary-50 border-r border-primary-200 p-4 transition-all duration-300 ${
				isCollapsed ? 'w-20' : 'w-64'
			}`}
		>
			<div className={`mb-8 ${isCollapsed ? 'text-center' : ''}`}>
				{!isCollapsed && (
					<h1 className='text-xl font-bold text-primary-800'>
						Jing Wu Method Online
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
				<NavItem
					to='/app/resources'
					icon={<FileText />}
					label='Resources'
					active={location.pathname === '/app/resources'}
					isCollapsed={isCollapsed}
				/>
				<NavItem
					to='/app/sifu-notes'
					icon={<Bot />}
					label="Sifu's Notes"
					active={location.pathname === '/app/sifu-notes'}
					isCollapsed={isCollapsed}
				/>
				{user?.isAdmin && (
					<NavItem
						to='/app/admin/blog'
						icon={<PenTool />}
						label='Blog'
						active={
							location.pathname === '/app/admin/blog' ||
							location.pathname.startsWith('/app/admin/blog/')
						}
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
}

const NavItem = ({
	icon,
	label,
	active = false,
	to,
	badge,
	isCollapsed,
}: NavItemProps) => {
	return (
		<Link
			to={to}
			className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
				active
					? 'bg-primary-100 text-primary-800'
					: 'text-primary-600 hover:text-primary-800'
			} ${isCollapsed ? 'justify-center' : ''}`}
			title={isCollapsed ? label : undefined}
		>
			{React.cloneElement(icon, { className: 'w-5 h-5' })}
			{!isCollapsed && <span className='flex-1 text-left'>{label}</span>}
			{badge !== undefined && !isCollapsed && (
				<span className='bg-secondary-500 text-white text-xs px-2 py-1 rounded-full'>
					{badge}
				</span>
			)}
		</Link>
	);
};

export default Sidebar;
