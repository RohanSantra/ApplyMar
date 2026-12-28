import { useState } from 'react';
import { notificationsApi } from '../../api/services.js';
import { getErrorMessage } from '../../api/client.js';
import { useAuth } from '../../app/auth-context.jsx';
import { navigate } from '../../app/router.js';
import { useResource } from '../../hooks/useResource.js';
import { useToast } from '../../components/feedback/ToastProvider.jsx';
import { Button, Card, EmptyState, Icon, Loading, SectionHeading, StatusBadge } from '../../components/ui.jsx';

function routeFor(item, role) {
  const type = String(item.referenceType ?? '').toUpperCase();
  if (role === 'ADMIN') return type === 'USER' ? '/admin/recruiters' : type === 'COMPANY' ? '/admin/companies' : '/admin/dashboard';
  if (type === 'COMPANY' && role === 'RECRUITER') return '/recruiter/company';
  if (type === 'PROFILE') return role === 'RECRUITER' ? '/recruiter/dashboard' : '/candidate/profile';
  if (type.includes('APPLICATION')) return role === 'RECRUITER' ? `/recruiter/applicants/${item.referenceId}` : `/candidate/applications/${item.referenceId}`;
  if (type.includes('JOB')) return role === 'RECRUITER' ? `/recruiter/jobs/${item.referenceId}` : `/jobs/${item.referenceId}`;
  if (type.includes('INTERVIEW')) return role === 'RECRUITER' ? '/recruiter/applicants' : `/candidate/interviews/${item.referenceId}`;
  return role === 'RECRUITER' ? '/recruiter/dashboard' : '/candidate/dashboard';
}

export function NotificationPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [page, setPage] = useState(0);
  const notifications = useResource(() => notificationsApi.list({ page, size: 20 }), `notifications-${page}`);
  const markRead = async (item, open = false) => {
    try {
      if (!item.readAt) await notificationsApi.markRead(item.id);
      if (open) navigate(routeFor(item, user?.roles?.[0]));
      else toast('Notification marked as read.');
      notifications.reload();
    } catch (error) { toast(getErrorMessage(error, 'Notification could not be updated.'), 'error'); }
  };
  const markAll = async () => {
    try { await notificationsApi.markAllRead(); toast('All notifications marked as read.'); notifications.reload(); }
    catch (error) { toast(getErrorMessage(error, 'Notifications could not be updated.'), 'error'); }
  };
  return <div className="page-stack"><SectionHeading eyebrow="Stay in the loop" title="Notifications" description="Updates connected to your applications and workspace." action={<Button variant="outline" onClick={markAll} disabled={!notifications.data?.items?.some((item) => !item.readAt)}>Mark all read</Button>} />
    {notifications.loading ? <Loading /> : notifications.error ? <Card className="error-card"><strong>Notifications unavailable</strong><p>{getErrorMessage(notifications.error)}</p><Button variant="outline" onClick={notifications.reload}>Try again</Button></Card> : notifications.data?.items?.length ? <Card className="notification-page-list">{notifications.data.items.map((item) => <article key={item.id} className={`notification-page-row ${!item.readAt ? 'unread' : ''}`}><span className="notification-mark"><Icon name="spark" size={16} /></span><div className="notification-page-copy"><div><strong>{item.title}</strong>{!item.readAt && <StatusBadge value="UNREAD" />}</div><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString()} · {String(item.type ?? '').replaceAll('_', ' ')}</small></div><div className="notification-page-actions"><Button size="sm" variant="outline" onClick={() => markRead(item, true)}>Open</Button>{!item.readAt && <Button size="sm" variant="quiet" onClick={() => markRead(item)}>Mark read</Button>}</div></article>)}<div className="pagination"><span>{notifications.data.totalElements} notifications · Page {page + 1} of {Math.max(notifications.data.totalPages, 1)}</span><div><Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</Button><Button variant="outline" size="sm" disabled={page + 1 >= notifications.data.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button></div></div></Card> : <EmptyState title="All caught up" description="There are no notifications for this workspace yet." />}
  </div>;
}

export default function NotificationFeature({ page }) {
  return page === 'NotificationPage' ? <NotificationPage /> : null;
}

