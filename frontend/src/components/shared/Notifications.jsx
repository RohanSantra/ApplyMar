import { useCallback, useEffect, useState } from 'react';
import { notificationsApi } from '../../api/services.js';
import { useToast } from '../feedback/ToastProvider.jsx';
import { Button, Icon } from '../ui.jsx';
import { navigate } from '../../app/router.js';
import { useAuth } from '../../app/auth-context.jsx';

function referencePath(notification, role) {
  const kind = String(notification.referenceType ?? '').toUpperCase();
  if (role === 'ADMIN') return kind === 'USER' ? '/admin/recruiters' : kind === 'COMPANY' ? '/admin/companies' : '/admin/dashboard';
  if (kind === 'COMPANY' && role === 'RECRUITER') return '/recruiter/company';
  if (kind === 'PROFILE') return role === 'RECRUITER' ? '/recruiter/dashboard' : '/candidate/profile';
  if (kind.includes('APPLICATION')) return role === 'RECRUITER' ? `/recruiter/applicants/${notification.referenceId}` : `/candidate/applications/${notification.referenceId}`;
  if (kind.includes('JOB')) return role === 'RECRUITER' ? `/recruiter/jobs/${notification.referenceId}` : `/jobs/${notification.referenceId}`;
  if (kind.includes('INTERVIEW')) return role === 'RECRUITER' ? '/recruiter/applicants' : `/candidate/interviews/${notification.referenceId}`;
  return role === 'RECRUITER' ? '/recruiter/dashboard' : '/candidate/dashboard';
}

export function Notifications() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState('');
  const toast = useToast();

  const refresh = useCallback(async () => {
    try {
      const [page, count] = await Promise.all([
        notificationsApi.list({ page: 0, size: 6 }),
        notificationsApi.unreadCount(),
      ]);
      setItems(page?.items ?? []);
      setUnread(Number(count?.count ?? 0));
      setError('');
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Notifications are temporarily unavailable.');
    }
  }, [user?.id]);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, 45000);
    const onFocus = () => refresh();
    const onVisibility = () => { if (document.visibilityState === 'visible') refresh(); };
    window.addEventListener('focus', onFocus);
    window.addEventListener('applymar:notifications-changed', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('applymar:notifications-changed', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [refresh]);

  const markAll = async () => {
    try {
      await notificationsApi.markAllRead();
      await refresh();
    } catch (requestError) {
      toast(requestError?.response?.data?.message || 'Could not mark notifications as read.', 'error');
    }
  };

  const openNotification = async (item) => {
    try {
      if (!item.readAt) await notificationsApi.markRead(item.id);
      setOpen(false);
      await refresh();
      navigate(referencePath(item, user?.roles?.[0]));
    } catch (requestError) {
      toast(requestError?.response?.data?.message || 'Could not open this notification.', 'error');
    }
  };

  return (
    <div className="notification-wrap">
      <button className="icon-button notification-trigger" type="button" aria-label={`Notifications, ${unread} unread`} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <Icon name="bell" />
        {unread > 0 && <span className="notification-dot">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && <div className="notification-popover">
        <header className="notification-head"><div><strong>Notifications</strong><span>{unread ? `${unread} unread` : 'All caught up'}</span></div><button className="text-button" type="button" onClick={markAll} disabled={!unread}>Mark all read</button></header>
        {error ? <p className="inline-error">{error}</p> : items.length ? <ul className="notification-list">
          {items.map((item) => <li key={item.id}>
            <button type="button" className={`notification-item ${!item.readAt ? 'unread' : ''}`} onClick={() => openNotification(item)}>
              <span className="notification-mark"><Icon name="spark" size={15} /></span>
              <span><strong>{item.title}</strong><small>{item.message}</small><time>{new Date(item.createdAt).toLocaleString()}</time></span>
            </button>
          </li>)}
        </ul> : <div className="notification-empty">No notifications yet.</div>}
        <Button variant="quiet" size="sm" className="notification-all" onClick={() => { setOpen(false); navigate('/notifications'); }}>View all notifications</Button>
      </div>}
    </div>
  );
}
