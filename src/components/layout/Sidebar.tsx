import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, BookOpen, Users, FileText, Settings, LogOut, MessageSquare } from 'lucide-react';
import { useMessages } from '../../contexts/MessageContext';

interface SidebarProps {
  user: any;
  onLogout: () => void;
  currentPage: string;
  isCollapsed: boolean;
}

const Sidebar = ({ user, onLogout, currentPage, isCollapsed }: SidebarProps) => {
  const { unreadCount } = useMessages();
  const unreadMessages = unreadCount(user.id);
  const location = useLocation();

  return (
    <aside className={`fixed left-0 top-0 h-screen bg-primary-50 border-r border-primary-200 p-4 transition-all duration-300 ${isCollapsed ? 'w-20' : 'w-64'}`}>
      <div className={`mb-8 ${isCollapsed ? 'text-center' : ''}`}>
        {!isCollapsed && <h1 className="text-xl font-bold text-primary-800">Jing Wu Foundation</h1>}
      </div>
      
      <nav className="space-y-1">
        <NavItem
          to="/"
          icon={<Home />}
          label="Dashboard"
          active={location.pathname === '/'}
          isCollapsed={isCollapsed}
        />
        <NavItem
          to="/courses"
          icon={<BookOpen />}
          label="Courses"
          active={location.pathname === '/courses' || location.pathname.startsWith('/course/')}
          isCollapsed={isCollapsed}
        />
        <NavItem
          to="/community"
          icon={<Users />}
          label="Community"
          active={location.pathname === '/community'}
          isCollapsed={isCollapsed}
        />
        <NavItem
          to="/messages"
          icon={<MessageSquare />}
          label="Messages"
          active={location.pathname === '/messages'}
          badge={unreadMessages > 0 ? unreadMessages : undefined}
          isCollapsed={isCollapsed}
        />
        <NavItem
          to="/resources"
          icon={<FileText />}
          label="Resources"
          active={location.pathname === '/resources'}
          isCollapsed={isCollapsed}
        />
        <NavItem
          to="/settings"
          icon={<Settings />}
          label="Settings"
          active={location.pathname === '/settings'}
          isCollapsed={isCollapsed}
        />
      </nav>
      
      <div className={`absolute bottom-4 w-full left-0 px-4 ${isCollapsed ? 'text-center' : ''}`}>
        <button
          onClick={onLogout}
          className={`flex items-center gap-2 text-primary-600 hover:text-primary-800 ${isCollapsed ? 'justify-center w-full' : ''}`}
        >
          <LogOut className="w-5 h-5" />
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

const NavItem = ({ icon, label, active = false, to, badge, isCollapsed }: NavItemProps) => {
  return (
    <Link
      to={to}
      className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
        active
          ? 'bg-primary-100 text-primary-800'
          : 'text-primary-600 hover:bg-primary-50 hover:text-primary-800'
      } ${isCollapsed ? 'justify-center' : ''}`}
      title={isCollapsed ? label : undefined}
    >
      {React.cloneElement(icon, { className: 'w-5 h-5' })}
      {!isCollapsed && <span className="flex-1 text-left">{label}</span>}
      {badge !== undefined && !isCollapsed && (
        <span className="bg-secondary-500 text-white text-xs px-2 py-1 rounded-full">
          {badge}
        </span>
      )}
    </Link>
  );
};

export default Sidebar;