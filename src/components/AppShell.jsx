import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity, ArrowUpRight, Bell, BriefcaseBusiness, Building2, ClipboardList,
  FileText, GraduationCap, LayoutDashboard, LogOut, MessageSquareText, Search, Settings2, Users,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext.jsx';

const studentLinks = [
  { to: '/student', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/student/profile', label: 'My profile', icon: GraduationCap },
  { to: '/student/opportunities', label: 'Opportunities', icon: Search },
  { to: '/student/recommendations', label: 'For you', icon: ArrowUpRight },
  { to: '/student/applications', label: 'Applications', icon: FileText },
  { to: '/student/assessments', label: 'Mock assessments', icon: ClipboardList },
  { to: '/student/interview', label: 'Mock interview', icon: MessageSquareText },
  { to: '/student/results', label: 'Assessment results', icon: Activity },
  { to: '/student/notifications', label: 'Notifications', icon: Bell },
];

const adminLinks = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/students', label: 'Students', icon: Users },
  { to: '/admin/companies', label: 'Companies', icon: Building2 },
  { to: '/admin/opportunities', label: 'Opportunities', icon: BriefcaseBusiness },
  { to: '/admin/applications', label: 'Applications', icon: FileText },
  { to: '/admin/questions', label: 'Question bank', icon: ClipboardList },
  { to: '/admin/assessments', label: 'Assessments', icon: GraduationCap },
  { to: '/admin/analytics', label: 'Analytics', icon: Activity },
];

export default function AppShell() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';
  const links = isAdmin ? adminLinks : studentLinks;

  function logout() {
    signOut();
    navigate('/login');
  }

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <NavLink to={isAdmin ? '/admin' : '/student'} className="brand-lockup">
          <span className="brand-mark"><span /></span>
          <span>career<span className="brand-light">bridge</span></span>
        </NavLink>
        <div className="workspace-label">{isAdmin ? 'PLACEMENT OFFICE' : 'STUDENT SPACE'}</div>
        <nav className="side-nav" aria-label="Main navigation">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          {!isAdmin && <NavLink to="/student/settings" className="nav-link"><Settings2 size={18} /><span>Preferences</span></NavLink>}
          <button type="button" className="nav-link nav-button" onClick={logout}>
            <LogOut size={18} /><span>Sign out</span>
          </button>
          <div className="account-chip">
            <span className="avatar">{user?.name?.slice(0, 1)?.toUpperCase() || 'U'}</span>
            <span className="account-copy"><strong>{user?.name}</strong><small>{isAdmin ? 'Administrator' : 'Student account'}</small></span>
          </div>
        </div>
      </aside>
      <main className="main-column">
        <header className="topbar">
          <div className="breadcrumbs">Career Bridge <span>/</span> {isAdmin ? 'Placement office' : 'Student workspace'}</div>
          <div className="topbar-right"><span className="status-dot" /> Connected workspace</div>
        </header>
        <div className="page-content"><Outlet /></div>
      </main>
    </div>
  );
}