import { useEffect, useMemo, useState } from 'react';
import { candidateApi, profileApi, publicApi } from '../../api/services.js';
import { getErrorMessage } from '../../api/client.js';
import { navigate } from '../../app/router.js';
import { useResource } from '../../hooks/useResource.js';
import { useToast } from '../../components/feedback/ToastProvider.jsx';
import { Button, Card, EmptyState, Field, Icon, Loading, Modal, SectionHeading, SelectField, StatCard, StatusBadge, TextAreaField } from '../../components/ui.jsx';
import { JobCard, JobExplorer } from '../public/Pages.jsx';
import { useAuth } from '../../app/auth-context.jsx';

const APPLICATION_STATUSES = ['APPLIED', 'SHORTLISTED', 'INTERVIEW', 'SELECTED', 'REJECTED'];
const INTERVIEW_ROUNDS = ['SCREENING', 'TECHNICAL', 'HR', 'MANAGERIAL', 'FINAL', 'OTHER'];
const INTERVIEW_MODES = ['ONLINE', 'OFFLINE', 'PHONE'];
const REMINDER_TYPES = ['INTERVIEW', 'FOLLOW_UP', 'ASSESSMENT', 'DEADLINE', 'OTHER'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];

function label(value) {
  return String(value ?? '').replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value, options = { year: 'numeric', month: 'short', day: 'numeric' }) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(undefined, options);
}

function formatTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function errorText(error) {
  return error ? getErrorMessage(error, 'This information is not available right now.') : '';
}

function ApplicationRow({ application, onToggle, onArchive }) {
  const source = application.source ?? application.applicationSource;
  return <tr>
    <td><a className="table-main-link" href={`#/candidate/applications/${application.id}`}>{application.jobTitle}</a><span className="table-subtext">{application.companyName}</span></td>
    <td><StatusBadge value={application.status} /></td>
    <td><span className={`source-label ${source === 'EXTERNAL' ? 'source-external' : ''}`}>{source ? label(source) : 'Source not returned'}</span></td>
    <td>{formatDate(application.appliedDate)}</td>
    <td><div className="table-actions"><button className={`icon-button ${application.favourite ? 'is-favourite' : ''}`} type="button" aria-label={application.favourite ? 'Remove favourite' : 'Add favourite'} onClick={() => onToggle(application)}><Icon name="spark" size={16} /></button><button className="icon-button" type="button" aria-label={application.archived ? 'Unarchive application' : 'Archive application'} onClick={() => onArchive(application)}><Icon name="more" size={18} /></button></div></td>
  </tr>;
}

export function CandidateDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const dashboard = useResource(() => candidateApi.dashboard(), 'candidate-dashboard');
  const jobs = useResource(() => publicApi.jobs({ page: 0, size: 3, sort: 'publishedAt' }), 'candidate-recommended-jobs');
  const stats = dashboard.data?.stats ?? {};
  const statuses = dashboard.data?.statusDistribution ?? [];
  const maxStatus = Math.max(1, ...statuses.map((item) => item.count));
  const error = dashboard.error || jobs.error;
  return <div className="page-stack">
    <div className="workspace-welcome"><SectionHeading eyebrow="Make room for your next chapter" title={`Good to see you, ${user?.name?.split(' ')[0] || 'there'}.`} description="A clear view of your search, your progress and what’s coming next." action={<Button onClick={() => navigate('/candidate/jobs')}>Explore jobs <Icon name="arrow" size={15} /></Button>} /><div className="welcome-footer"><span><span className="live-dot" />Your search, all together</span><time>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</time></div></div>
    {dashboard.loading ? <Loading label="Loading your dashboard…" /> : dashboard.error ? <Card className="error-card"><strong>Dashboard unavailable</strong><p>{errorText(dashboard.error)}</p><Button variant="outline" onClick={dashboard.reload}>Try again</Button></Card> : <>
      <div className="stat-grid stat-grid-four">
        <StatCard label="Applications" value={stats.totalApplications} note="Across your search" icon="briefcase" tone="green" />
        <StatCard label="In progress" value={stats.activeApplications} note="Not yet concluded" icon="chart" tone="blue" />
        <StatCard label="Interviews" value={stats.interviewsScheduled} note="Scheduled conversations" icon="calendar" tone="gold" />
        <StatCard label="Reminders" value={stats.pendingReminders} note="Still to take care of" icon="clock" tone="lilac" />
      </div>
      <div className="workspace-quick-actions"><a href="#/candidate/applications/new"><Icon name="plus" size={17} /><span>Track an application</span><Icon name="arrow" size={14} /></a><a href="#/candidate/pipeline"><Icon name="chart" size={17} /><span>View your pipeline</span><Icon name="arrow" size={14} /></a><a href="#/candidate/calendar"><Icon name="calendar" size={17} /><span>Plan your next step</span><Icon name="arrow" size={14} /></a></div>
      {!!dashboard.data?.actionRequired?.length && <div className="attention-strip"><span className="attention-symbol"><Icon name="spark" size={19} /></span><div><strong>A little attention goes a long way</strong><p>{dashboard.data.actionRequired[0].message}</p></div><a className="text-link" href={dashboard.data.actionRequired[0].applicationId ? `#/candidate/applications/${dashboard.data.actionRequired[0].applicationId}` : '#/candidate/reminders'}>Take a look <Icon name="arrow" size={14} /></a></div>}
      <div className="dashboard-grid">
        <Card className="dashboard-panel"><div className="panel-heading"><div><span className="eyebrow">Search momentum</span><h2>Application stages</h2></div><a className="text-link" href="#/candidate/pipeline">Open pipeline <Icon name="arrow" size={14} /></a></div>
          {statuses.length ? <div className="stage-bars">{statuses.map((item) => <div className="stage-bar-row" key={item.status}><span>{label(item.status)}</span><div className="stage-bar-track"><i style={{ width: `${(item.count / maxStatus) * 100}%` }} /></div><strong>{item.count}</strong></div>)}</div> : <EmptyState title="Your stages will show here" description="As applications move forward, you’ll see the distribution here." />}
          {dashboard.data?.conversion && <div className="conversion-row"><span>Interview rate <strong>{dashboard.data.conversion.interviewRate}%</strong></span><span>Selection rate <strong>{dashboard.data.conversion.selectionRate}%</strong></span></div>}
        </Card>
        <Card className="dashboard-panel next-panel"><div className="panel-heading"><div><span className="eyebrow">Coming up</span><h2>Interviews & reminders</h2></div><a className="text-link" href="#/candidate/calendar">Calendar <Icon name="arrow" size={14} /></a></div>
          <div className="upcoming-list">
            {(dashboard.data?.upcomingInterviews ?? []).slice(0, 3).map((item) => <a className="upcoming-item" key={`i-${item.id}`} href={`#/candidate/interviews/${item.id}`}><span className="upcoming-icon"><Icon name="calendar" size={16} /></span><span><strong>{label(item.roundName)} · {item.companyName}</strong><small>{formatTime(item.scheduledAt)}</small></span><Icon name="arrow" size={15} /></a>)}
            {(dashboard.data?.upcomingReminders ?? []).slice(0, 3).map((item) => <a className="upcoming-item" key={`r-${item.id}`} href="#/candidate/reminders"><span className="upcoming-icon upcoming-reminder"><Icon name="clock" size={16} /></span><span><strong>{item.title}</strong><small>{formatTime(item.remindAt)}</small></span><Icon name="arrow" size={15} /></a>)}
            {!dashboard.data?.upcomingInterviews?.length && !dashboard.data?.upcomingReminders?.length && <p className="quiet-note">Nothing scheduled yet. Add a reminder or prepare for your next conversation.</p>}
          </div>
        </Card>
      </div>
      <Card className="dashboard-panel"><div className="panel-heading"><div><span className="eyebrow">Latest activity</span><h2>Recent applications</h2></div><a className="text-link" href="#/candidate/applications">All applications <Icon name="arrow" size={14} /></a></div>
        {dashboard.data?.recentApplications?.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Role</th><th>Status</th><th>Updated</th><th /></tr></thead><tbody>{dashboard.data.recentApplications.map((item) => <tr key={item.id}><td><a className="table-main-link" href={`#/candidate/applications/${item.id}`}>{item.jobTitle}</a><span className="table-subtext">{item.companyName}</span></td><td><StatusBadge value={item.status} /></td><td>{formatDate(item.updatedAt)}</td><td><a className="text-link" href={`#/candidate/applications/${item.id}`}>Details <Icon name="arrow" size={13} /></a></td></tr>)}</tbody></table></div> : <EmptyState title="Your search starts here" description="Once you track an application, it’ll appear here." action={<Button onClick={() => navigate('/candidate/jobs')}>Explore roles</Button>} />}
      </Card>
      <div className="section-heading compact-heading"><div><span className="eyebrow">Published by verified employers</span><h2>Roles to explore</h2></div><a className="text-link" href="#/candidate/jobs">Browse all <Icon name="arrow" size={14} /></a></div>
      {jobs.loading ? <Loading label="Loading jobs…" /> : jobs.error ? <Card className="error-card"><p>{errorText(jobs.error)}</p></Card> : jobs.data?.items?.length ? <div className="job-grid">{jobs.data.items.map((job) => <JobCard key={job.id} job={job} />)}</div> : <EmptyState title="No new roles right now" description="Check back soon for recently published opportunities." />}
      {error && !dashboard.error && <p className="quiet-note">{errorText(error)}</p>}
    </>}
  </div>;
}

export function ExploreJobsPage() {
  return <div className="page-stack"><JobExplorer title="Find your next role." description="Explore current opportunities from verified employers." compact /></div>;
}

export function ApplicationsPage() {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [records, setRecords] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const result = await candidateApi.applications({ page, size: 10, search: query.trim() || undefined, status: status || undefined, sort: 'createdAt', direction: 'desc' });
        if (active) { setRecords(result); setError(''); }
      } catch (requestError) { if (active) setError(getErrorMessage(requestError, 'Applications could not be loaded.')); }
      finally { if (active) setLoading(false); }
    }, query ? 250 : 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [page, query, status]);
  const mutate = async (item, action) => {
    try {
      if (action === 'favourite') await candidateApi.favourite(item.id, !item.favourite);
      else await candidateApi.archive(item.id, !item.archived);
      setRecords((value) => value ? { ...value, items: value.items.map((application) => application.id === item.id ? { ...application, [action]: !application[action] } : application) } : value);
      toast(action === 'favourite' ? (item.favourite ? 'Removed from favourites.' : 'Added to favourites.') : (item.archived ? 'Application restored.' : 'Application archived.'));
    } catch (requestError) { toast(getErrorMessage(requestError), 'error'); }
  };
  return <div className="page-stack">
    <SectionHeading eyebrow="Your search" title="Applications" description="Keep every opportunity and its next step in view." action={<Button onClick={() => navigate('/candidate/applications/new')}><Icon name="plus" size={16} /> Track an external role</Button>} />
    <Card className="list-toolbar"><div className="toolbar-search"><Icon name="search" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="Search role or company" aria-label="Search applications" /></div><label className="filter-control"><Icon name="filter" /><select value={status} aria-label="Filter by status" onChange={(event) => { setStatus(event.target.value); setPage(0); }}><option value="">All statuses</option>{APPLICATION_STATUSES.map((item) => <option value={item} key={item}>{label(item)}</option>)}</select></label></Card>
    {loading ? <Loading label="Loading applications…" /> : error ? <Card className="error-card"><strong>Applications unavailable</strong><p>{error}</p></Card> : records?.items?.length ? <Card className="table-card"><div className="table-scroll"><table className="data-table"><thead><tr><th>Role</th><th>Status</th><th>Source</th><th>Applied</th><th>Actions</th></tr></thead><tbody>{records.items.map((item) => <ApplicationRow key={item.id} application={item} onToggle={(record) => mutate(record, 'favourite')} onArchive={(record) => mutate(record, 'archived')} />)}</tbody></table></div>
      <div className="pagination"><span>{records.totalElements} applications · Page {records.page + 1} of {Math.max(records.totalPages, 1)}</span><div><Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</Button><Button variant="outline" size="sm" disabled={page + 1 >= records.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button></div></div>
    </Card> : <EmptyState title="No applications match this view" description="Try another filter or start by tracking a role you’re interested in." action={<Button onClick={() => navigate('/candidate/jobs')}>Explore jobs</Button>} />}
  </div>;
}

export function ExternalApplicationFormPage() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ companyName: '', jobTitle: '', jobType: 'FULL_TIME', workMode: 'ONSITE', location: '', salary: '', jobUrl: '', jobDescription: '', recruiterName: '', recruiterEmail: '', recruiterPhone: '', priority: 'MEDIUM', appliedDate: new Date().toISOString().slice(0, 10), deadline: '' });
  const update = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const application = await candidateApi.createExternalApplication({ ...form, deadline: form.deadline || null });
      toast('External application added to your tracker.');
      navigate(`/candidate/applications/${application.id}`);
    } catch (requestError) { setError(getErrorMessage(requestError, 'Application could not be saved.')); }
    finally { setBusy(false); }
  };
  return <div className="page-stack narrow-page">
    <a className="back-link" href="#/candidate/applications">← Applications</a>
    <SectionHeading eyebrow="Manual tracking" title="Add an external application" description="Record an opportunity you applied to outside ApplyMar." />
    <Card><form className="form-grid" onSubmit={submit}>
      <Field label="Company" value={form.companyName} onChange={update('companyName')} required maxLength={150} />
      <Field label="Role title" value={form.jobTitle} onChange={update('jobTitle')} required maxLength={180} />
      <SelectField label="Employment type" value={form.jobType} onChange={update('jobType')}>{['FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'CONTRACT'].map((value) => <option key={value} value={value}>{label(value)}</option>)}</SelectField>
      <SelectField label="Work mode" value={form.workMode} onChange={update('workMode')}>{['ONSITE', 'REMOTE', 'HYBRID'].map((value) => <option key={value} value={value}>{label(value)}</option>)}</SelectField>
      <Field label="Location" value={form.location} onChange={update('location')} />
      <Field label="Compensation" value={form.salary} onChange={update('salary')} />
      <Field label="Application URL" type="url" value={form.jobUrl} onChange={update('jobUrl')} />
      <Field label="Recruiter contact" value={form.recruiterName} onChange={update('recruiterName')} />
      <Field label="Recruiter email" type="email" value={form.recruiterEmail} onChange={update('recruiterEmail')} />
      <Field label="Recruiter phone" value={form.recruiterPhone} onChange={update('recruiterPhone')} />
      <SelectField label="Priority" value={form.priority} onChange={update('priority')}>{PRIORITIES.map((value) => <option key={value} value={value}>{label(value)}</option>)}</SelectField>
      <Field label="Applied on" type="date" value={form.appliedDate} onChange={update('appliedDate')} required />
      <Field label="Deadline (optional)" type="date" value={form.deadline} onChange={update('deadline')} />
      <TextAreaField className="full-span" label="Job description or notes" value={form.jobDescription} onChange={update('jobDescription')} rows={4} maxLength={5000} />
      {error && <p className="form-error full-span" role="alert">{error}</p>}
      <div className="form-actions full-span"><Button variant="outline" onClick={() => navigate('/candidate/applications')}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Add to tracker'}</Button></div>
    </form></Card>
  </div>;
}

export function ApplicationDetailsPage({ id }) {
  const toast = useToast();
  const [details, setDetails] = useState(null);
  const [history, setHistory] = useState([]);
  const [checklist, setChecklist] = useState([]);
  const [newTask, setNewTask] = useState('');
  const [reminderOpen, setReminderOpen] = useState(false);
  const [reminder, setReminder] = useState({ title: '', description: '', type: 'FOLLOW_UP', remindAt: '' });
  const [status, setStatus] = useState('APPLIED');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = async () => {
    setLoading(true); setError('');
    try {
      const [application, timeline, list] = await Promise.all([candidateApi.application(id), candidateApi.history(id), candidateApi.checklist(id)]);
      setDetails(application); setHistory(timeline ?? []); setChecklist(list?.items ?? (Array.isArray(list) ? list : [])); setStatus(application.status);
    } catch (requestError) { setError(getErrorMessage(requestError, 'Application details could not be loaded.')); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [id]);
  const source = details?.source ?? details?.applicationSource;
  const updateStatus = async () => {
    setBusy(true);
    try { await candidateApi.updateExternalStatus(id, status); toast('External application status updated.'); await load(); }
    catch (requestError) { toast(getErrorMessage(requestError), 'error'); }
    finally { setBusy(false); }
  };
  const toggleTask = async (task) => {
    try { await candidateApi.completeChecklistItem(task.id, !task.completed); await load(); }
    catch (requestError) { toast(getErrorMessage(requestError), 'error'); }
  };
  const addTask = async (event) => {
    event.preventDefault();
    if (!newTask.trim()) return;
    try {
      await candidateApi.createChecklistItem(id, { title: newTask.trim(), category: 'OTHER', priority: 'MEDIUM', dueAt: null });
      setNewTask(''); await load();
    } catch (requestError) { toast(getErrorMessage(requestError), 'error'); }
  };
  const archive = async () => {
    try { await candidateApi.archive(id, !details.archived); toast(details.archived ? 'Application restored.' : 'Application archived.'); await load(); }
    catch (requestError) { toast(getErrorMessage(requestError), 'error'); }
  };
  const addReminder = async (event) => {
    event.preventDefault();
    try {
      await candidateApi.createReminder(id, { ...reminder, remindAt: new Date(reminder.remindAt).toISOString(), inAppEnabled: true, emailEnabled: false });
      toast('Reminder added to your schedule.');
      setReminderOpen(false);
      setReminder({ title: '', description: '', type: 'FOLLOW_UP', remindAt: '' });
      await load();
    } catch (requestError) { toast(getErrorMessage(requestError, 'Reminder could not be created.'), 'error'); }
  };
  if (loading) return <Loading label="Loading application…" />;
  if (error || !details) return <div className="page-stack"><a className="back-link" href="#/candidate/applications">← Applications</a><Card className="error-card"><h2>Application unavailable</h2><p>{error}</p><Button variant="outline" onClick={load}>Try again</Button></Card></div>;
  return <div className="page-stack">
    <a className="back-link" href="#/candidate/applications">← Applications</a>
    <SectionHeading eyebrow={details.companyName} title={details.jobTitle} description={`Applied ${formatDate(details.appliedDate)}${details.location ? ` · ${details.location}` : ''}`} action={<Button variant="outline" onClick={archive}>{details.archived ? 'Restore' : 'Archive'}</Button>} />
    <div className="detail-grid">
      <div className="page-stack">
        <Card className="dashboard-panel"><div className="panel-heading"><div><span className="eyebrow">Current stage</span><h2>{label(details.status)}</h2></div><StatusBadge value={details.status} /></div>
          <div className="application-summary"><span><small>Application source</small><strong>{source ? label(source) : 'Not returned by API'}</strong></span><span><small>Priority</small><strong>{label(details.priority)}</strong></span><span><small>Days in stage</small><strong>{details.daysInCurrentStage ?? 0}</strong></span><span><small>Preparation</small><strong>{details.checklistProgress ?? 0}%</strong></span></div>
          {source === 'EXTERNAL' ? <div className="inline-status-editor"><SelectField label="Update external status" value={status} onChange={(event) => setStatus(event.target.value)}>{APPLICATION_STATUSES.map((value) => <option value={value} key={value}>{label(value)}</option>)}</SelectField><Button size="sm" onClick={updateStatus} disabled={busy}>{busy ? 'Saving…' : 'Update status'}</Button></div> : source === 'INTERNAL' ? <p className="quiet-note">Hiring status for an internal application is managed by the recruiter.</p> : <p className="data-note">The live application response omits its source. Status editing is hidden to avoid changing an internal hiring decision.</p>}
        </Card>
        <Card className="dashboard-panel"><div className="panel-heading"><div><span className="eyebrow">Your preparation</span><h2>Checklist</h2></div><span className="soft-tag">{checklist.filter((item) => item.completed).length} / {checklist.length} done</span></div>
          {checklist.length ? <ul className="checklist">{checklist.map((task) => <li key={task.id}><label className="checklist-item"><input type="checkbox" checked={task.completed} onChange={() => toggleTask(task)} /><span className="custom-check"><Icon name="check" size={13} /></span><span><strong>{task.title}</strong><small>{label(task.category)} · {label(task.priority)}</small></span></label></li>)}</ul> : <p className="quiet-note">No preparation tasks have been created for this application yet.</p>}
          <form className="add-inline-form" onSubmit={addTask}><input aria-label="New preparation task" placeholder="Add a preparation task" value={newTask} onChange={(event) => setNewTask(event.target.value)} maxLength={180} /><Button size="sm" type="submit" disabled={!newTask.trim()}><Icon name="plus" size={15} /> Add</Button></form>
        </Card>
        <Card className="dashboard-panel"><div className="panel-heading"><div><span className="eyebrow">Application history</span><h2>Timeline</h2></div></div>
          {history.length ? <ol className="timeline">{history.map((item) => <li key={item.id}><span className="timeline-dot" /><div><strong>{label(item.newStatus)}</strong><small>{formatTime(item.changedAt)}</small>{item.notes && <p>{item.notes}</p>}</div></li>)}</ol> : <p className="quiet-note">There are no status updates to show yet.</p>}
        </Card>
      </div>
      <aside className="page-stack"><Card><h3>Role details</h3><dl className="detail-list"><div><dt>Employment</dt><dd>{label(details.jobType)}</dd></div><div><dt>Work mode</dt><dd>{label(details.workMode)}</dd></div><div><dt>Compensation</dt><dd>{details.salary || 'Not listed'}</dd></div><div><dt>Deadline</dt><dd>{formatDate(details.deadline)}</dd></div><div><dt>Interviews</dt><dd>{details.interviewCount ?? 0}</dd></div></dl>{details.jobUrl && <a className="text-link" href={details.jobUrl} target="_blank" rel="noreferrer">Open original listing <Icon name="external" size={14} /></a>}<Button className="reminder-create-button" variant="outline" onClick={() => setReminderOpen(true)}><Icon name="bell" size={15} /> Add reminder</Button></Card>
        {details.jobDescription && <Card><h3>Notes from the listing</h3><p className="preserve-lines">{details.jobDescription}</p></Card>}
      </aside>
    </div>
    {reminderOpen && <Modal title="Add application reminder" onClose={() => setReminderOpen(false)} footer={<><Button variant="outline" onClick={() => setReminderOpen(false)}>Cancel</Button><Button form="application-reminder" type="submit">Save reminder</Button></>}>
      <form id="application-reminder" className="form-stack" onSubmit={addReminder}><Field label="Reminder title" value={reminder.title} onChange={(event) => setReminder((value) => ({ ...value, title: event.target.value }))} maxLength={180} required /><TextAreaField label="Details (optional)" value={reminder.description} onChange={(event) => setReminder((value) => ({ ...value, description: event.target.value }))} maxLength={1000} rows={3} /><SelectField label="Type" value={reminder.type} onChange={(event) => setReminder((value) => ({ ...value, type: event.target.value }))}>{REMINDER_TYPES.map((value) => <option value={value} key={value}>{label(value)}</option>)}</SelectField><Field label="Remind me at" type="datetime-local" value={reminder.remindAt} onChange={(event) => setReminder((value) => ({ ...value, remindAt: event.target.value }))} required /><p className="data-note">This reminder is saved in ApplyMar and shown in your calendar.</p></form>
    </Modal>}
  </div>;
}

export function CandidatePipelinePage() {
  const { data, loading, error, reload } = useResource(() => candidateApi.pipeline(), 'candidate-pipeline');
  return <div className="page-stack"><SectionHeading eyebrow="Your search" title="Application pipeline" description="See each opportunity in the stage it’s currently in." action={<span className="soft-tag">{data?.totalApplications ?? 0} total</span>} />
    {loading ? <Loading /> : error ? <Card className="error-card"><p>{errorText(error)}</p><Button variant="outline" onClick={reload}>Try again</Button></Card> : <div className="pipeline-board">{(data?.stages ?? []).map((stage) => <section className="pipeline-column" key={stage.status}><header><span>{label(stage.status)}</span><strong>{stage.count}</strong></header>{stage.applications?.length ? stage.applications.map((app) => <a href={`#/candidate/applications/${app.id}`} className="pipeline-card" key={app.id}><strong>{app.jobTitle}</strong><span>{app.companyName}</span><small>{app.daysInCurrentStage} days in stage</small></a>) : <div className="pipeline-empty">No applications</div>}</section>)}</div>}
  </div>;
}

export function InterviewsPage() {
  const toast = useToast();
  const interviews = useResource(() => candidateApi.interviews(), 'candidate-interviews');
  const applications = useResource(() => candidateApi.applications({ page: 0, size: 100 }), 'candidate-interview-applications');
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ applicationId: '', roundName: 'SCREENING', scheduledAt: '', mode: 'ONLINE', venue: '', interviewer: '', notes: '' });
  const update = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.value }));
  const create = async (event) => {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      await candidateApi.createInterview(form.applicationId, { ...form, applicationId: undefined, scheduledAt: new Date(form.scheduledAt).toISOString(), reminders: [] });
      toast('Interview details added.');
      setShowForm(false); setForm((value) => ({ ...value, scheduledAt: '', notes: '' })); interviews.reload();
    } catch (requestError) { setError(getErrorMessage(requestError, 'Interview could not be added.')); }
    finally { setBusy(false); }
  };
  return <div className="page-stack"><SectionHeading eyebrow="Preparation" title="Interviews" description="Keep interview details and personal preparation in one place." action={<Button onClick={() => setShowForm(true)}><Icon name="plus" size={16} /> Add interview</Button>} />
    {interviews.loading ? <Loading /> : interviews.error ? <Card className="error-card"><p>{errorText(interviews.error)}</p><Button variant="outline" onClick={interviews.reload}>Try again</Button></Card> : interviews.data?.length ? <div className="interview-grid">{interviews.data.map((item) => <a href={`#/candidate/interviews/${item.id}`} className="interview-card" key={item.id}><div className="interview-date"><strong>{new Date(item.scheduledAt).getDate()}</strong><span>{new Date(item.scheduledAt).toLocaleDateString(undefined, { month: 'short' })}</span></div><div className="interview-info"><span className="eyebrow">{label(item.roundName)}</span><h3>{item.jobTitle}</h3><p>{item.companyName} · {formatTime(item.scheduledAt)}</p><span className="soft-tag">{label(item.mode)}</span></div><Icon name="arrow" /></a>)}</div> : <EmptyState title="No interviews on your calendar" description="Add an interview to keep the schedule and your personal notes together." action={<Button onClick={() => setShowForm(true)}>Add an interview</Button>} />}
    {showForm && <Modal title="Add interview details" onClose={() => setShowForm(false)} footer={<><Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button><Button form="interview-create" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save interview'}</Button></>}>
      <form id="interview-create" className="form-grid" onSubmit={create}><SelectField className="full-span" label="Application" value={form.applicationId} onChange={update('applicationId')} required><option value="">Choose an application</option>{(applications.data?.items ?? []).map((app) => <option key={app.id} value={app.id}>{app.jobTitle} · {app.companyName}</option>)}</SelectField><SelectField label="Round" value={form.roundName} onChange={update('roundName')}>{INTERVIEW_ROUNDS.map((value) => <option key={value}>{value}</option>)}</SelectField><SelectField label="Format" value={form.mode} onChange={update('mode')}>{INTERVIEW_MODES.map((value) => <option key={value}>{value}</option>)}</SelectField><Field className="full-span" label="Date and time" type="datetime-local" value={form.scheduledAt} onChange={update('scheduledAt')} required /><Field label="Location or link" value={form.venue} onChange={update('venue')} maxLength={1000} /><Field label="Interviewer" value={form.interviewer} onChange={update('interviewer')} maxLength={120} /><TextAreaField className="full-span" label="Private preparation notes" value={form.notes} onChange={update('notes')} maxLength={3000} rows={3} />{error && <p className="form-error full-span">{error}</p>}</form>
    </Modal>}
  </div>;
}

export function InterviewDetailsPage({ id }) {
  const toast = useToast();
  const interview = useResource(() => candidateApi.interview(id), `candidate-interview-${id}`);
  const questions = useResource(() => candidateApi.interviewQuestions(id), `candidate-interview-questions-${id}`);
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState('');
  const [selfRating, setSelfRating] = useState('');
  const [improvementAreas, setImprovementAreas] = useState('');
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (interview.data) {
      setNotes(interview.data.notes ?? '');
      setFeedback(interview.data.feedback ?? '');
      setSelfRating(interview.data.selfRating ?? '');
      setImprovementAreas(interview.data.improvementAreas ?? '');
    }
  }, [interview.data]);
  const save = async (event) => {
    event.preventDefault(); setBusy(true);
    try {
      const value = interview.data;
      await candidateApi.updateInterview(id, { roundName: value.roundName, scheduledAt: value.scheduledAt, mode: value.mode, venue: value.venue ?? '', interviewer: value.interviewer ?? '', notes, feedback, selfRating: selfRating ? Number(selfRating) : null, improvementAreas, result: value.result, reminders: [] });
      toast('Interview notes saved.'); interview.reload();
    } catch (requestError) { toast(getErrorMessage(requestError), 'error'); }
    finally { setBusy(false); }
  };
  const addQuestion = async (event) => {
    event.preventDefault();
    if (!question.trim()) return;
    try { await candidateApi.addQuestion(id, { question: question.trim(), answer: '', improvedAnswer: '', category: 'Preparation' }); setQuestion(''); questions.reload(); }
    catch (requestError) { toast(getErrorMessage(requestError), 'error'); }
  };
  if (interview.loading) return <Loading label="Loading interview…" />;
  if (interview.error) return <div className="page-stack"><Card className="error-card"><h2>Interview unavailable</h2><p>{errorText(interview.error)}</p></Card></div>;
  const value = interview.data;
  return <div className="page-stack"><a className="back-link" href="#/candidate/interviews">← Interviews</a><SectionHeading eyebrow={`${value.companyName} · ${label(value.roundName)}`} title={value.jobTitle} description={formatTime(value.scheduledAt)} action={<StatusBadge value={value.result} />} />
    <div className="detail-grid"><Card><div className="panel-heading"><div><span className="eyebrow">Your preparation</span><h2>Personal notes</h2></div></div><form className="form-stack" onSubmit={save}><TextAreaField label="Preparation notes" value={notes} onChange={(event) => setNotes(event.target.value)} rows={4} maxLength={3000} /><TextAreaField label="What went well / candidate-visible feedback" value={feedback} onChange={(event) => setFeedback(event.target.value)} rows={3} maxLength={3000} /><SelectField label="Self rating" value={selfRating} onChange={(event) => setSelfRating(event.target.value)}><option value="">Not rated</option>{[1, 2, 3, 4, 5].map((number) => <option value={number} key={number}>{number} / 5</option>)}</SelectField><TextAreaField label="Areas to improve" value={improvementAreas} onChange={(event) => setImprovementAreas(event.target.value)} rows={3} maxLength={3000} /><Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save notes'}</Button></form></Card>
      <Card><div className="panel-heading"><div><span className="eyebrow">Your question bank</span><h2>Practice questions</h2></div><span className="soft-tag">{questions.data?.length ?? 0}</span></div>{questions.loading ? <Loading /> : questions.error ? <p className="inline-error">{errorText(questions.error)}</p> : questions.data?.length ? <ul className="question-list">{questions.data.map((item) => <li key={item.id}><strong>{item.question}</strong>{item.answer && <p>{item.answer}</p>}<small>{item.category || 'General'}</small></li>)}</ul> : <p className="quiet-note">Add a question you’d like to practice.</p>}<form className="add-inline-form" onSubmit={addQuestion}><input aria-label="Practice question" placeholder="Add a practice question" value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={1000} /><Button size="sm" type="submit" disabled={!question.trim()}><Icon name="plus" size={15} /></Button></form><p className="data-note">These notes are private to your candidate workspace.</p></Card>
    </div>
  </div>;
}

export function QuestionBankPage() {
  const toast = useToast();
  const questions = useResource(() => candidateApi.questions(), 'question-bank');
  const interviews = useResource(() => candidateApi.interviews(), 'question-bank-interviews');
  const [search, setSearch] = useState('');
  const filtered = useMemo(() => (questions.data ?? []).filter((item) => `${item.question} ${item.category} ${item.companyName}`.toLowerCase().includes(search.toLowerCase())), [questions.data, search]);
  const remove = async (item) => {
    try { await candidateApi.deleteQuestion(item.id); toast('Question removed.'); questions.reload(); }
    catch (requestError) { toast(getErrorMessage(requestError), 'error'); }
  };
  return <div className="page-stack"><SectionHeading eyebrow="Preparation" title="Question bank" description="Keep your practice questions and notes close to upcoming conversations." />
    <Card className="list-toolbar"><div className="toolbar-search"><Icon name="search" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search questions or category" aria-label="Search question bank" /></div></Card>
    {questions.loading ? <Loading /> : questions.error ? <Card className="error-card"><p>{errorText(questions.error)}</p></Card> : filtered.length ? <div className="question-grid">{filtered.map((item) => <Card className="question-card" key={item.id}><div className="question-card-top"><span className="soft-tag">{item.category || 'General'}</span><button className="icon-button" aria-label="Delete question" type="button" onClick={() => remove(item)}><Icon name="close" size={16} /></button></div><h3>{item.question}</h3>{item.answer && <p>{item.answer}</p>}{item.improvedAnswer && <p className="improved-answer">{item.improvedAnswer}</p>}<small>{item.companyName ? `${item.jobTitle} · ${item.companyName}` : 'Personal question'}</small></Card>)}</div> : <EmptyState title="No questions saved" description="Add questions from an interview’s detail page to build a focused practice list." action={<Button variant="outline" onClick={() => navigate('/candidate/interviews')}>View interviews</Button>} />}
  </div>;
}

export function RemindersPage() {
  const toast = useToast();
  const reminders = useResource(() => candidateApi.reminders(), 'candidate-reminders');
  const summary = useResource(() => candidateApi.reminderSummary(), 'candidate-reminder-summary');
  const action = async (id, type) => {
    try {
      if (type === 'complete') await candidateApi.completeReminder(id);
      if (type === 'snooze') await candidateApi.snoozeReminder(id, 60);
      if (type === 'delete') await candidateApi.deleteReminder(id);
      toast(type === 'complete' ? 'Reminder completed.' : type === 'snooze' ? 'Reminder snoozed for an hour.' : 'Reminder deleted.');
      reminders.reload(); summary.reload();
    } catch (requestError) { toast(getErrorMessage(requestError), 'error'); }
  };
  return <div className="page-stack"><SectionHeading eyebrow="Stay on track" title="Reminders" description="A gentle nudge for the tasks and deadlines you’ve chosen to remember." />
    <div className="stat-grid stat-grid-four"><StatCard label="Total" value={summary.data?.total} icon="bell" /><StatCard label="Overdue" value={summary.data?.overdue} icon="clock" tone="gold" /><StatCard label="Upcoming" value={summary.data?.upcoming} icon="calendar" tone="blue" /><StatCard label="Completed" value={summary.data?.completed} icon="check" tone="lilac" /></div>
    {reminders.loading ? <Loading /> : reminders.error ? <Card className="error-card"><p>{errorText(reminders.error)}</p></Card> : reminders.data?.length ? <Card className="reminder-list">{reminders.data.map((item) => <div className={`reminder-row ${item.completed ? 'reminder-done' : ''}`} key={item.id}><span className="upcoming-icon"><Icon name={item.type === 'INTERVIEW' ? 'calendar' : 'clock'} size={16} /></span><div className="reminder-copy"><strong>{item.title}</strong><p>{item.description || `${item.jobTitle ?? ''}${item.companyName ? ` · ${item.companyName}` : ''}`}</p><small>{formatTime(item.remindAt)} · {label(item.type)}</small></div><StatusBadge value={item.status} /><div className="reminder-actions">{!item.completed && <><Button size="sm" variant="outline" onClick={() => action(item.id, 'snooze')}>Snooze</Button><Button size="sm" variant="quiet" onClick={() => action(item.id, 'complete')}>Done</Button></>}<button className="icon-button" type="button" aria-label="Delete reminder" onClick={() => action(item.id, 'delete')}><Icon name="close" size={16} /></button></div></div>)}</Card> : <EmptyState title="No reminders yet" description="Reminders attached to applications and interviews will appear here." />}
  </div>;
}

export function CalendarPage() {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const monthString = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
  const events = useResource(() => candidateApi.calendar(monthString), `candidate-calendar-${monthString}`);
  const shift = (amount) => setMonth((value) => new Date(value.getFullYear(), value.getMonth() + amount, 1));
  return <div className="page-stack"><SectionHeading eyebrow="Your schedule" title="Calendar" description="Interviews and reminders connected to your applications." action={<div className="calendar-controls"><Button size="sm" variant="outline" onClick={() => shift(-1)} aria-label="Previous month">‹</Button><strong>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</strong><Button size="sm" variant="outline" onClick={() => shift(1)} aria-label="Next month">›</Button></div>} />
    {events.loading ? <Loading /> : events.error ? <Card className="error-card"><p>{errorText(events.error)}</p><Button variant="outline" onClick={events.reload}>Try again</Button></Card> : events.data?.length ? <div className="calendar-event-list">{events.data.map((event) => <Card className="calendar-event" key={event.id}><div className="calendar-event-date"><strong>{new Date(event.startAt).getDate()}</strong><span>{new Date(event.startAt).toLocaleDateString(undefined, { month: 'short' })}</span></div><div><span className="eyebrow">{label(event.type)} · {formatTime(event.startAt)}</span><h3>{event.title}</h3><small>{event.completed ? 'Completed' : 'Upcoming'}</small></div><StatusBadge value={event.completed ? 'COMPLETED' : 'PENDING'} /></Card>)}</div> : <EmptyState title="A clear month ahead" description="No interviews or reminders are scheduled for this month." action={<Button variant="outline" onClick={() => navigate('/candidate/reminders')}>View reminders</Button>} />}
  </div>;
}

export function SavedJobsPage() {
  const toast = useToast();
  const saved = useResource(() => candidateApi.savedJobs({ page: 0, size: 100 }), 'candidate-saved-jobs');
  const remove = async (job) => {
    try { await candidateApi.unsaveJob(job.id); toast('Role removed from saved jobs.'); saved.reload(); }
    catch (requestError) { toast(getErrorMessage(requestError), 'error'); }
  };
  return <div className="page-stack"><SectionHeading eyebrow="Keep possibilities close" title="Saved jobs" description="Roles you’ve bookmarked for a closer look." action={<Button variant="outline" onClick={() => navigate('/candidate/jobs')}>Explore jobs <Icon name="arrow" size={15} /></Button>} />
    {saved.loading ? <Loading /> : saved.error ? <Card className="error-card"><p>{errorText(saved.error)}</p></Card> : saved.data?.items?.length ? <div className="job-grid">{saved.data.items.map((job) => <JobCard key={job.id} job={job} action={<Button variant="quiet" size="sm" onClick={() => remove(job)}>Remove</Button>} />)}</div> : <EmptyState title="No saved roles yet" description="Save a role while you explore. It’ll be waiting here when you’re ready." action={<Button onClick={() => navigate('/candidate/jobs')}>Explore jobs</Button>} />}
  </div>;
}

export function CandidateProfilePage() {
  const toast = useToast();
  const profile = useResource(() => profileApi.get(), 'candidate-profile');
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (profile.data) setForm({ name: profile.data.name ?? '', avatarUrl: profile.data.avatarUrl ?? '', phone: profile.data.phone ?? '', education: profile.data.education ?? '', skills: profile.data.skills ?? '', bio: profile.data.bio ?? '', timezone: profile.data.timezone ?? 'UTC' }); }, [profile.data]);
  const update = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try { await profileApi.update(form); toast('Profile saved.'); profile.reload(); }
    catch (requestError) { setError(getErrorMessage(requestError, 'Profile could not be saved.')); }
    finally { setBusy(false); }
  };
  return <div className="page-stack narrow-page"><SectionHeading eyebrow="Your details" title="Candidate profile" description="Keep your contact details and profile information current." />
    {profile.loading ? <Loading /> : profile.error ? <Card className="error-card"><p>{errorText(profile.error)}</p></Card> : form && <Card><form className="form-grid" onSubmit={submit}><Field className="full-span" label="Full name" value={form.name} onChange={update('name')} required maxLength={120} /><Field className="full-span" label="Avatar URL (optional)" type="url" value={form.avatarUrl} onChange={update('avatarUrl')} maxLength={500} /><Field label="Phone" value={form.phone} onChange={update('phone')} maxLength={30} /><Field label="Education" value={form.education} onChange={update('education')} maxLength={200} /><TextAreaField className="full-span" label="Skills" value={form.skills} onChange={update('skills')} rows={3} maxLength={500} hint="Use a comma-separated list." /><TextAreaField className="full-span" label="About you" value={form.bio} onChange={update('bio')} rows={4} maxLength={2000} /><Field className="full-span" label="Time zone" value={form.timezone} onChange={update('timezone')} required maxLength={60} hint="Use an IANA time-zone name, such as America/Toronto." />{error && <p className="form-error full-span">{error}</p>}<div className="form-actions full-span"><Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</Button></div></form><p className="data-note">Resume uploads and cover-letter submission are not available in the current backend API.</p></Card>}
  </div>;
}

export function CandidateSettingsPage() {
  const toast = useToast();
  const profile = useResource(() => profileApi.get(), 'candidate-settings');
  const [emailRemindersEnabled, setEmailRemindersEnabled] = useState(false);
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '' });
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (profile.data) setEmailRemindersEnabled(Boolean(profile.data.emailRemindersEnabled)); }, [profile.data]);
  const savePreferences = async () => {
    setBusy(true);
    try { await profileApi.preferences({ emailRemindersEnabled }); toast('Notification preference saved.'); }
    catch (error) { toast(getErrorMessage(error), 'error'); }
    finally { setBusy(false); }
  };
  const changePassword = async (event) => {
    event.preventDefault(); setBusy(true);
    try { await profileApi.updatePassword(password); setPassword({ currentPassword: '', newPassword: '' }); toast('Password updated.'); }
    catch (error) { toast(getErrorMessage(error), 'error'); }
    finally { setBusy(false); }
  };
  return <div className="page-stack narrow-page"><SectionHeading eyebrow="Account preferences" title="Settings" description="Choose how ApplyMar keeps you informed and manage your sign-in details." />
    {profile.loading ? <Loading /> : profile.error ? <Card className="error-card"><p>{errorText(profile.error)}</p></Card> : <>
      <Card><div className="panel-heading"><div><span className="eyebrow">Email</span><h2>Reminder preferences</h2></div></div><label className="toggle-row"><span><strong>Email reminders</strong><small>Receive email reminders for scheduled tasks and interviews.</small></span><input type="checkbox" checked={emailRemindersEnabled} onChange={(event) => setEmailRemindersEnabled(event.target.checked)} /></label><Button onClick={savePreferences} disabled={busy}>Save preference</Button></Card>
      <Card><div className="panel-heading"><div><span className="eyebrow">Security</span><h2>Change password</h2></div></div><form className="form-stack" onSubmit={changePassword}><Field label="Current password" type="password" value={password.currentPassword} onChange={(event) => setPassword((value) => ({ ...value, currentPassword: event.target.value }))} required /><Field label="New password" type="password" minLength={8} value={password.newPassword} onChange={(event) => setPassword((value) => ({ ...value, newPassword: event.target.value }))} required /><Button type="submit" disabled={busy}>Update password</Button></form></Card>
    </>}
  </div>;
}

export default function CandidateFeature({ page, params }) {
  const pages = { CandidateDashboardPage, ExploreJobsPage, ApplicationsPage, ExternalApplicationFormPage, ApplicationDetailsPage, CandidatePipelinePage, InterviewsPage, InterviewDetailsPage, QuestionBankPage, RemindersPage, CalendarPage, SavedJobsPage, CandidateProfilePage, CandidateSettingsPage };
  const Page = pages[page];
  return Page ? <Page {...params} /> : null;
}

