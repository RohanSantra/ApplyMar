import { useMemo, useState } from 'react';
import { adminApi } from '../../api/services.js';
import { getErrorMessage } from '../../api/client.js';
import { navigate } from '../../app/router.js';
import { useResource } from '../../hooks/useResource.js';
import { useToast } from '../../components/feedback/ToastProvider.jsx';
import { Button, Card, EmptyState, Icon, Loading, Modal, SectionHeading, SelectField, StatCard, StatusBadge, TextAreaField } from '../../components/ui.jsx';

const label = (value) => String(value ?? '').replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
const dateLabel = (value) => value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';
const ACCOUNT_STATES = ['ACTIVE', 'SUSPENDED', 'DISABLED'];

function getError(error) {
  return error ? getErrorMessage(error, 'This information is not available right now.') : '';
}

function AuditList({ logs }) {
  return <div className="audit-list">{logs.map((entry) => <article className="audit-row" key={entry.id}><span className="audit-mark"><Icon name="clock" size={16} /></span><div className="audit-main"><div><strong>{label(entry.action)}</strong><span className="audit-result">{label(entry.result ?? 'RECORDED')}</span></div><p>{entry.actor?.name || 'Platform actor'} · {entry.entityType ?? entry.resource ?? 'Resource'}{entry.entityId ? ` #${entry.entityId}` : ''}</p>{entry.reason && <small>Reason: {entry.reason}</small>}</div><time>{dateLabel(entry.createdAt)}</time></article>)}</div>;
}

export function AdminDashboardPage() {
  const users = useResource(() => adminApi.users({ page: 0, size: 1 }), 'admin-dashboard-users');
  const recruiters = useResource(() => adminApi.recruiters({ page: 0, size: 100 }), 'admin-dashboard-recruiters');
  const companies = useResource(() => adminApi.companies({ page: 0, size: 1 }), 'admin-dashboard-companies');
  const audit = useResource(() => adminApi.auditLogs({ page: 0, size: 5 }), 'admin-dashboard-audit');
  const pending = (recruiters.data?.items ?? []).filter((item) => item.approvalStatus === 'PENDING_APPROVAL').length;
  const error = users.error || recruiters.error || companies.error;
  return <div className="page-stack"><SectionHeading eyebrow="Platform oversight" title="Good afternoon." description="A clear view of user access, recruiter approvals and company verification." />
    {users.loading || recruiters.loading || companies.loading ? <Loading label="Loading platform overview…" /> : error ? <Card className="error-card"><strong>Platform overview unavailable</strong><p>{getError(error)}</p></Card> : <>
      <div className="stat-grid stat-grid-three"><StatCard label="Platform users" value={users.data?.totalElements ?? '—'} note="Candidate and recruiter accounts" icon="users" tone="blue" /><StatCard label="Recruiter approvals" value={pending} note="Pending in the first 100 recruiter records" icon="clock" tone="gold" /><StatCard label="Companies" value={companies.data?.totalElements ?? '—'} note="All verification states" icon="briefcase" tone="green" /></div>
      <div className="admin-shortcuts"><Card className="shortcut-card"><span className="feature-icon"><Icon name="users" /></span><span className="eyebrow">Access and trust</span><h2>Review recruiter requests</h2><p>Approve or reject recruiter access with a recorded reason.</p><Button variant="outline" onClick={() => navigate('/admin/recruiters')}>Review approvals <Icon name="arrow" size={14} /></Button></Card><Card className="shortcut-card"><span className="feature-icon"><Icon name="briefcase" /></span><span className="eyebrow">Company verification</span><h2>Confirm company profiles</h2><p>View submitted company information and update its verification state.</p><Button variant="outline" onClick={() => navigate('/admin/companies')}>Review companies <Icon name="arrow" size={14} /></Button></Card></div>
      <Card className="dashboard-panel"><div className="panel-heading"><div><span className="eyebrow">Recent activity</span><h2>Audit log</h2></div><a className="text-link" href="#/admin/audit-logs">View all <Icon name="arrow" size={14} /></a></div>{audit.loading ? <Loading /> : audit.error ? <p className="inline-error">{getError(audit.error)}</p> : audit.data?.items?.length ? <AuditList logs={audit.data.items} /> : <EmptyState title="No audit events yet" description="Administrative actions will appear here when recorded by the backend." />}</Card>
      <p className="data-note">Job moderation, platform reports, email monitoring and aggregate platform growth are not exposed by the current admin API.</p>
    </>}
  </div>;
}

export function UsersPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const users = useResource(() => adminApi.users({ page, size: 20, search: search.trim() || undefined }), `admin-users-${page}-${search}`);
  const records = users.data?.items ?? [];
  return <div className="page-stack"><SectionHeading eyebrow="Platform access" title="Users" description="Search account records and review their current access state." />
    <Card className="list-toolbar"><div className="toolbar-search"><Icon name="search" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} aria-label="Search users" placeholder="Search name or email" /></div><span className="toolbar-total">{users.data?.totalElements ?? '—'} users</span></Card>
    {users.loading ? <Loading /> : users.error ? <Card className="error-card"><p>{getError(users.error)}</p><Button variant="outline" onClick={users.reload}>Try again</Button></Card> : records.length ? <Card className="table-card"><div className="table-scroll"><table className="data-table"><thead><tr><th>User</th><th>Role</th><th>Account</th><th>Profile</th><th /></tr></thead><tbody>{records.map((user) => <tr key={user.id}><td><a className="table-main-link" href={`#/admin/users/${user.id}`}>{user.name}</a><span className="table-subtext">{user.email}</span></td><td><div className="role-badges">{user.roles?.map((role) => <span className="soft-tag" key={role}>{label(role)}</span>)}</div></td><td><StatusBadge value={user.accountStatus} /></td><td>{user.profileCompleted ? 'Complete' : 'In progress'}</td><td><a className="text-link" href={`#/admin/users/${user.id}`}>Review <Icon name="arrow" size={13} /></a></td></tr>)}</tbody></table></div><div className="pagination"><span>Page {page + 1} of {Math.max(users.data.totalPages, 1)}</span><div><Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</Button><Button variant="outline" size="sm" disabled={page + 1 >= users.data.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button></div></div></Card> : <EmptyState title="No users found" description="Try a different search term." />}
  </div>;
}

export function UserDetailsPage({ id }) {
  const toast = useToast();
  const user = useResource(() => adminApi.user(id), `admin-user-${id}`);
  const [action, setAction] = useState('');
  const [status, setStatus] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const openAction = (next) => { setAction(next); setStatus(next); setReason(''); };
  const save = async (event) => {
    event.preventDefault();
    if (!reason.trim()) return;
    setBusy(true);
    try { await adminApi.updateUserStatus(id, status, reason.trim()); toast('Account status updated.'); setAction(''); user.reload(); }
    catch (error) { toast(getError(error), 'error'); }
    finally { setBusy(false); }
  };
  if (user.loading) return <Loading label="Loading account…" />;
  if (user.error) return <div className="page-stack"><a className="back-link" href="#/admin/users">← Users</a><Card className="error-card"><p>{getError(user.error)}</p></Card></div>;
  const record = user.data;
  return <div className="page-stack"><a className="back-link" href="#/admin/users">← Users</a><SectionHeading eyebrow="Account record" title={record.name} description={record.email} action={<StatusBadge value={record.accountStatus} />} />
    <div className="detail-grid"><Card><span className="eyebrow">Identity and access</span><h2>Account details</h2><dl className="detail-list"><div><dt>Roles</dt><dd>{record.roles?.map(label).join(', ') || '—'}</dd></div><div><dt>Approval</dt><dd>{label(record.approvalStatus)}</dd></div><div><dt>Profile</dt><dd>{record.profileCompleted ? 'Complete' : 'Incomplete'}</dd></div><div><dt>Authentication provider</dt><dd>{label(record.authProvider)}</dd></div><div><dt>Email verified</dt><dd>{record.emailVerified ? 'Yes' : 'No'}</dd></div></dl><p className="data-note">Credentials and authentication secrets are never displayed.</p></Card><Card><span className="eyebrow">Account controls</span><h2>Change access state</h2><p className="muted">Suspending or disabling an account invalidates protected access. Add a reason for the audit record.</p><div className="button-row"><Button variant="outline" onClick={() => openAction('SUSPENDED')} disabled={record.accountStatus === 'SUSPENDED'}>Suspend account</Button><Button variant="quiet" onClick={() => openAction('ACTIVE')} disabled={record.accountStatus === 'ACTIVE'}>Restore access</Button><Button variant="quiet" onClick={() => openAction('DISABLED')} disabled={record.accountStatus === 'DISABLED'}>Disable account</Button></div></Card></div>
    {action && <Modal title="Confirm account status change" onClose={() => setAction('')} footer={<><Button variant="outline" onClick={() => setAction('')}>Cancel</Button><Button variant="danger" form="account-status-form" type="submit" disabled={busy || !reason.trim()}>{busy ? 'Saving…' : `Set ${label(status)}`}</Button></>}>
      <form id="account-status-form" className="form-stack" onSubmit={save}><SelectField label="New account status" value={status} onChange={(event) => setStatus(event.target.value)}>{ACCOUNT_STATES.map((item) => <option key={item} value={item}>{label(item)}</option>)}</SelectField><TextAreaField label="Reason (required)" value={reason} onChange={(event) => setReason(event.target.value)} rows={4} maxLength={1000} required /><p className="data-note">This action is recorded in the platform audit log.</p></form>
    </Modal>}
  </div>;
}

export function RecruiterApprovalsPage() {
  const toast = useToast();
  const [page, setPage] = useState(0);
  const recruiters = useResource(() => adminApi.recruiters({ page, size: 20 }), `admin-recruiters-${page}`);
  const [selected, setSelected] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useMemo(() => (recruiters.data?.items ?? []).filter((item) => item.approvalStatus === 'PENDING_APPROVAL'), [recruiters.data]);
  const decide = async (approved) => {
    if (!reason.trim()) return;
    setBusy(true);
    try { await adminApi.updateRecruiterApproval(selected.id, approved, reason.trim()); toast(approved ? 'Recruiter approved.' : 'Recruiter request rejected.'); setSelected(null); setReason(''); recruiters.reload(); }
    catch (error) { toast(getError(error), 'error'); }
    finally { setBusy(false); }
  };
  return <div className="page-stack"><SectionHeading eyebrow="Access review" title="Recruiter approvals" description="Review recruiter registration requests before company hiring tools are enabled." action={<span className="soft-tag">{pending.length} pending in loaded results</span>} />
    {recruiters.loading ? <Loading /> : recruiters.error ? <Card className="error-card"><p>{getError(recruiters.error)}</p></Card> : pending.length ? <><div className="approval-grid">{pending.map((item) => <Card className="approval-card" key={item.id}><div className="approval-card-head"><span className="avatar-large">{item.name?.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><div><h2>{item.name}</h2><span>{item.email}</span></div><StatusBadge value={item.approvalStatus} /></div><dl className="detail-list"><div><dt>Account state</dt><dd>{label(item.accountStatus)}</dd></div><div><dt>Profile complete</dt><dd>{item.profileCompleted ? 'Yes' : 'No'}</dd></div><div><dt>Email verified</dt><dd>{item.emailVerified ? 'Yes' : 'No'}</dd></div></dl><p className="data-note">Company name and job title are not included in the recruiter response.</p><div className="button-row"><Button onClick={() => { setSelected({ ...item, approved: true }); setReason(''); }}>Approve</Button><Button variant="outline" onClick={() => { setSelected({ ...item, approved: false }); setReason(''); }}>Reject</Button></div></Card>)}</div><div className="pagination"><span>Page {page + 1} of {Math.max(recruiters.data?.totalPages ?? 1, 1)}</span><div><Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</Button><Button size="sm" variant="outline" disabled={page + 1 >= (recruiters.data?.totalPages ?? 1)} onClick={() => setPage((value) => value + 1)}>Next</Button></div></div></> : <EmptyState title="No pending recruiter requests" description="New recruiter registrations will appear here for review." />}
    {selected && <Modal title={selected.approved ? 'Approve recruiter access?' : 'Reject recruiter request?'} onClose={() => setSelected(null)} footer={<><Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button><Button variant={selected.approved ? 'primary' : 'danger'} onClick={() => decide(selected.approved)} disabled={busy || !reason.trim()}>{busy ? 'Saving…' : selected.approved ? 'Approve recruiter' : 'Reject request'}</Button></>}>
      <div className="confirm-summary"><strong>{selected.name}</strong><span>{selected.email}</span></div><TextAreaField label="Reason (required)" value={reason} onChange={(event) => setReason(event.target.value)} rows={4} maxLength={1000} required /><p className="data-note">The decision and reason are persisted by the backend.</p>
    </Modal>}
  </div>;
}

export function CompaniesPage() {
  const toast = useToast();
  const [page, setPage] = useState(0);
  const companies = useResource(() => adminApi.companies({ page, size: 20 }), `admin-companies-${page}`);
  const records = companies.data?.items ?? [];
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const showDecision = (company, next) => { setSelected(company); setStatus(next); setReason(''); };
  const save = async (event) => {
    event.preventDefault(); if (!reason.trim()) return; setBusy(true);
    try { await adminApi.updateCompanyVerification(selected.id, status, reason.trim()); toast(`Company verification set to ${label(status)}.`); setSelected(null); companies.reload(); }
    catch (error) { toast(getError(error), 'error'); }
    finally { setBusy(false); }
  };
  return <div className="page-stack"><SectionHeading eyebrow="Organization review" title="Companies" description="Review employer profiles and record verification decisions." action={<span className="soft-tag">{companies.data?.totalElements ?? '—'} companies</span>} />
    {companies.loading ? <Loading /> : companies.error ? <Card className="error-card"><p>{getError(companies.error)}</p></Card> : records.length ? <Card className="table-card"><div className="table-scroll"><table className="data-table"><thead><tr><th>Company</th><th>Industry</th><th>Location</th><th>Verification</th><th>Created</th><th>Review</th></tr></thead><tbody>{records.map((company) => <tr key={company.id}><td><strong className="table-main-text">{company.name}</strong><span className="table-subtext">{company.website || 'Website not provided'}</span></td><td>{company.industry || '—'}</td><td>{company.location || '—'}</td><td><StatusBadge value={company.verificationStatus} /></td><td>{company.createdAt ? new Date(company.createdAt).toLocaleDateString() : '—'}</td><td><div className="table-actions"><button className="text-button" type="button" onClick={() => showDecision(company, 'VERIFIED')}>Verify</button><button className="text-button text-danger" type="button" onClick={() => showDecision(company, 'REJECTED')}>Reject</button><button className="text-button" type="button" onClick={() => showDecision(company, 'PENDING')}>Reset</button></div></td></tr>)}</tbody></table></div><div className="pagination"><span>Page {page + 1} of {Math.max(companies.data.totalPages, 1)}</span><div><Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</Button><Button size="sm" variant="outline" disabled={page + 1 >= companies.data.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button></div></div></Card> : <EmptyState title="No company records" description="Company profiles will appear here after recruiters submit them." />}
    {selected && <Modal title="Confirm company verification" onClose={() => setSelected(null)} footer={<><Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button><Button variant={status === 'REJECTED' ? 'danger' : 'primary'} form="company-status-form" type="submit" disabled={busy || !reason.trim()}>{busy ? 'Saving…' : `Set ${label(status)}`}</Button></>}>
      <form id="company-status-form" className="form-stack" onSubmit={save}><div className="confirm-summary"><strong>{selected.name}</strong><span>{selected.website || selected.location || 'Company profile'}</span></div><SelectField label="Verification state" value={status} onChange={(event) => setStatus(event.target.value)}>{['PENDING', 'VERIFIED', 'REJECTED'].map((value) => <option key={value} value={value}>{label(value)}</option>)}</SelectField><TextAreaField label="Reason (required)" value={reason} onChange={(event) => setReason(event.target.value)} rows={4} maxLength={1000} required /></form>
    </Modal>}
  </div>;
}

export function AuditLogsPage() {
  const [page, setPage] = useState(0);
  const audit = useResource(() => adminApi.auditLogs({ page, size: 20 }), `admin-audit-${page}`);
  return <div className="page-stack"><SectionHeading eyebrow="Accountability" title="Audit log" description="Administrative actions and their recorded reasons." />
    {audit.loading ? <Loading /> : audit.error ? <Card className="error-card"><p>{getError(audit.error)}</p></Card> : audit.data?.items?.length ? <Card className="dashboard-panel"><AuditList logs={audit.data.items} /><div className="pagination"><span>{audit.data.totalElements} records · Page {page + 1} of {Math.max(audit.data.totalPages, 1)}</span><div><Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</Button><Button variant="outline" size="sm" disabled={page + 1 >= audit.data.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button></div></div></Card> : <EmptyState title="No audit events yet" description="Administrative changes will appear here when they are recorded." />}
    <p className="data-note">The backend returns audit action, actor, resource, reason, metadata and timestamp. This view intentionally does not display credentials or private candidate content.</p>
  </div>;
}

export default function AdminFeature({ page, params }) {
  const pages = { AdminDashboardPage, UsersPage, UserDetailsPage, RecruiterApprovalsPage, CompaniesPage, AuditLogsPage };
  const Page = pages[page];
  return Page ? <Page {...params} /> : null;
}

