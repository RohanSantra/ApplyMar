import { useEffect, useState } from 'react';
import { useAuth } from '../../app/auth-context.jsx';
import { currentPath, navigate } from '../../app/router.js';
import { mockMode } from '../../api/client.js';
import { Icon } from '../ui.jsx';
import { Notifications } from './Notifications.jsx';
import brand from '../../assets/applymar.svg';
import { DemoRoleSwitcher } from './DemoRoleSwitcher.jsx';
import { WorkspaceSearch } from './WorkspaceSearch.jsx';

const navigation = {
  CANDIDATE: [
    { label: 'Overview', path: '/candidate/dashboard', icon: 'home' },
    { label: 'Explore jobs', path: '/candidate/jobs', icon: 'search' },
    { label: 'Applications', path: '/candidate/applications', icon: 'briefcase' },
    { label: 'Pipeline', path: '/candidate/pipeline', icon: 'chart' },
    { label: 'Interviews', path: '/candidate/interviews', icon: 'calendar' },
    { label: 'Question bank', path: '/candidate/question-bank', icon: 'spark' },
    { label: 'Reminders', path: '/candidate/reminders', icon: 'clock' },
    { label: 'Calendar', path: '/candidate/calendar', icon: 'calendar' },
    { label: 'Saved jobs', path: '/candidate/saved-jobs', icon: 'bookmark' },
    { label: 'Profile', path: '/candidate/profile', icon: 'user' },
  ],
  RECRUITER: [
    { label: 'Overview', path: '/recruiter/dashboard', icon: 'home' },
    { label: 'Job postings', path: '/recruiter/jobs', icon: 'briefcase' },
    { label: 'Applicants', path: '/recruiter/applicants', icon: 'users' },
    { label: 'Hiring pipeline', path: '/recruiter/pipeline', icon: 'chart' },
    { label: 'Company profile', path: '/recruiter/company', icon: 'user' },
    { label: 'My profile', path: '/recruiter/profile', icon: 'settings' },
  ],
  ADMIN: [
    { label: 'Overview', path: '/admin/dashboard', icon: 'home' },
    { label: 'Users', path: '/admin/users', icon: 'users' },
    { label: 'Recruiter approvals', path: '/admin/recruiters', icon: 'check' },
    { label: 'Companies', path: '/admin/companies', icon: 'briefcase' },
    { label: 'Audit log', path: '/admin/audit-logs', icon: 'clock' },
  ],
};

function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem('applymar-theme') || 'system');
  useEffect(() => {
    const apply = () => {
      const effective = theme === 'system'
        ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : theme;
      document.documentElement.dataset.theme = effective;
    };
    apply();
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener?.('change', apply);
    return () => media.removeEventListener?.('change', apply);
  }, [theme]);
  const cycle = () => {
    const next = theme === 'system' ? 'light' : theme === 'light' ? 'dark' : 'system';
    localStorage.setItem('applymar-theme', next);
    setTheme(next);
  };
  return { theme, cycle };
}

function roleTitle(user) {
  if (user?.roles?.includes('ADMIN')) return 'Platform admin';
  if (user?.roles?.includes('RECRUITER')) return 'Recruiter workspace';
  return 'Candidate workspace';
}

export function AppShell({ children }) {
  const { user, signOut, demoAccess } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { theme, cycle } = useTheme();
  const role = user?.roles?.includes('ADMIN') ? 'ADMIN' : user?.roles?.includes('RECRUITER') ? 'RECRUITER' : 'CANDIDATE';
  const nav = navigation[role] ?? navigation.CANDIDATE;
  const path = currentPath();
  const pending = user?.roles?.includes('RECRUITER') && (user.accountStatus !== 'ACTIVE' || user.approvalStatus !== 'APPROVED');
  const visibleNav = pending ? nav.filter((item) => item.path.endsWith('/dashboard') || item.path.endsWith('/profile')) : nav;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <a className="brand-lockup" href="#/" onClick={() => setMobileNavOpen(false)}>
          <img src={brand} alt="" /><span>applymar<small>CAREERS, ORGANIZED</small></span>
        </a>
        <div className="workspace-label">{roleTitle(user)}</div>
        <nav className="side-nav" aria-label="Workspace navigation">
          {visibleNav.map((item) => {
            const active = path === item.path || (path.startsWith(`${item.path}/`) && item.path !== '/candidate/jobs');
            return <a key={item.path} href={`#${item.path}`} className={`nav-link ${active ? 'nav-active' : ''}`} onClick={() => setMobileNavOpen(false)}>
              <Icon name={item.icon} size={18} /><span>{item.label}</span>{active && <span className="nav-indicator" />}
            </a>;
          })}
        </nav>
        <div className="sidebar-bottom">
          {demoAccess && <div className="mock-notice"><span className="mock-dot" />{mockMode ? 'Development mock data' : 'Development demo accounts'}</div>}
          <div className="sidebar-help"><span className="help-mark"><Icon name="spark" size={15} /></span><div><strong>Keep moving forward</strong><small>Your next step is one click away.</small></div></div>
          <button type="button" className="nav-link signout-link" onClick={async () => { await signOut(); navigate('/'); }}><Icon name="logout" size={18} /><span>Sign out</span></button>
        </div>
      </aside>
      {mobileNavOpen && <button className="mobile-scrim" type="button" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <div className="shell-main">
        <header className="topbar">
          <button type="button" className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Icon name="menu" /></button>
          <div className="topbar-context"><span className="eyebrow">{roleTitle(user)}</span><strong>{visibleNav.find((item) => path === item.path || path.startsWith(`${item.path}/`))?.label || 'Your workspace'}</strong></div>
          <div className="topbar-actions">
            <WorkspaceSearch navigation={visibleNav} />
            <DemoRoleSwitcher />
            <button className="icon-button theme-button" type="button" onClick={cycle} aria-label={`Theme: ${theme}. Change theme`} title={`Theme: ${theme}`}><Icon name={theme === 'dark' ? 'moon' : 'sun'} /></button>
            <Notifications />
            <button type="button" className="avatar-button" aria-label="Open profile" onClick={() => navigate(role === 'ADMIN' ? '/admin/dashboard' : role === 'RECRUITER' ? '/recruiter/profile' : '/candidate/profile')}>
              {user?.avatarUrl ? <img src={user.avatarUrl} alt="" /> : <span>{user?.name?.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span>}
            </button>
          </div>
        </header>
        <main className="workspace-content">{children}</main>
      </div>
    </div>
  );
}

