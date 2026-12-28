import { useEffect, useMemo, useState } from 'react';
import { profileApi, recruiterApi } from '../../api/services.js';
import { getErrorMessage } from '../../api/client.js';
import { useAuth } from '../../app/auth-context.jsx';
import { navigate } from '../../app/router.js';
import { useResource } from '../../hooks/useResource.js';
import { useToast } from '../../components/feedback/ToastProvider.jsx';
import { Button, Card, EmptyState, Field, Icon, Loading, Modal, SectionHeading, SelectField, StatCard, StatusBadge, TextAreaField } from '../../components/ui.jsx';

const JOB_STATUSES = ['DRAFT', 'PUBLISHED', 'PAUSED', 'CLOSED', 'ARCHIVED'];
const HIRING_STATUSES = ['APPLIED', 'SHORTLISTED', 'INTERVIEW', 'SELECTED', 'REJECTED'];
const JOB_TYPES = ['FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'CONTRACT'];
const WORK_MODES = ['ONSITE', 'REMOTE', 'HYBRID'];
const blankJob = { title: '', department: '', category: '', description: '', responsibilities: '', requirements: '', benefits: '', qualification: '', experienceMin: '', experienceMax: '', jobType: 'FULL_TIME', workMode: 'ONSITE', location: '', salaryMin: '', salaryMax: '', currency: 'USD', vacancies: '1', applicationDeadline: '', expectedJoiningDate: '' };
const jobFormValues = (job) => Object.fromEntries(
  Object.entries({ ...blankJob, ...(job ?? {}) }).map(([key, value]) => [key, value ?? (key === 'currency' ? blankJob.currency : '')]),
);
const label = (value) => String(value ?? '').replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
const dateLabel = (value) => value ? new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—';
const asNumberOrNull = (value) => value === '' || value == null ? null : Number(value);

function errorText(error) {
  return error ? getErrorMessage(error, 'This information is not available right now.') : '';
}

function jobPayload(form) {
  return {
    title: form.title,
    department: form.department,
    category: form.category,
    description: form.description,
    responsibilities: form.responsibilities,
    requirements: form.requirements,
    benefits: form.benefits,
    qualification: form.qualification,
    jobType: form.jobType,
    workMode: form.workMode,
    location: form.location,
    currency: form.currency,
    experienceMin: asNumberOrNull(form.experienceMin),
    experienceMax: asNumberOrNull(form.experienceMax),
    salaryMin: asNumberOrNull(form.salaryMin),
    salaryMax: asNumberOrNull(form.salaryMax),
    vacancies: asNumberOrNull(form.vacancies),
    applicationDeadline: form.applicationDeadline || null,
    expectedJoiningDate: form.expectedJoiningDate || null,
  };
}

export function RecruiterDashboardPage() {
  const jobs = useResource(() => recruiterApi.jobs({ page: 0, size: 100 }), 'recruiter-dashboard-jobs');
  const company = useResource(() => recruiterApi.company(), 'recruiter-dashboard-company');
  const values = jobs.data?.items ?? [];
  const active = values.filter((job) => job.status === 'PUBLISHED').length;
  const drafts = values.filter((job) => job.status === 'DRAFT').length;
  return <div className="page-stack"><SectionHeading eyebrow="Recruiting workspace" title="A thoughtful way to hire." description={company.data?.name ? `Manage opportunities for ${company.data.name}.` : 'Manage your company’s published roles and hiring stages.'} action={<Button onClick={() => navigate('/recruiter/jobs/new')}><Icon name="plus" size={16} /> Create a job</Button>} />
    {jobs.loading ? <Loading label="Loading your company roles…" /> : jobs.error ? <Card className="error-card"><strong>Recruiter workspace unavailable</strong><p>{errorText(jobs.error)}</p><Button variant="outline" onClick={jobs.reload}>Try again</Button></Card> : <>
      <div className="stat-grid stat-grid-three"><StatCard label="Published roles" value={active} note="Currently visible to candidates" icon="briefcase" tone="green" /><StatCard label="Drafts" value={drafts} note="Ready for review" icon="settings" tone="gold" /><StatCard label="All roles" value={jobs.data?.totalElements ?? values.length} note="Across your workspace" icon="chart" tone="blue" /></div>
      <div className="dashboard-grid"><Card className="dashboard-panel"><div className="panel-heading"><div><span className="eyebrow">Your openings</span><h2>Recent job posts</h2></div><a className="text-link" href="#/recruiter/jobs">Manage jobs <Icon name="arrow" size={14} /></a></div>
        {values.length ? <div className="compact-record-list">{values.slice(0, 5).map((job) => <a className="compact-record" key={job.id} href={`#/recruiter/jobs/${job.id}`}><span className="company-mark">{job.title?.slice(0, 1)}</span><span className="compact-record-copy"><strong>{job.title}</strong><small>{job.department || job.category || company.data?.name || 'Company role'}</small></span><StatusBadge value={job.status} /><Icon name="arrow" size={14} /></a>)}</div> : <EmptyState title="Create your first role" description="Draft a job and publish it when your company is ready." action={<Button onClick={() => navigate('/recruiter/jobs/new')}>Create a job</Button>} />}
      </Card>
      <Card className="dashboard-panel"><span className="eyebrow">Hiring activity</span><h2>Applicants are ready when your role is.</h2><p className="muted">Review candidates for each role, keep hiring decisions organized, and give every application a clear next step.</p><div className="feature-icon"><Icon name="users" /></div><Button variant="outline" onClick={() => navigate('/recruiter/applicants')}>Review applicants <Icon name="arrow" size={14} /></Button></Card></div>
    </>}
  </div>;
}

export function ManageJobsPage() {
  const toast = useToast();
  const [page, setPage] = useState(0);
  const jobs = useResource(() => recruiterApi.jobs({ page, size: 20 }), `recruiter-jobs-${page}`);
  const [filter, setFilter] = useState('');
  const records = useMemo(() => (jobs.data?.items ?? []).filter((job) => !filter || job.status === filter), [jobs.data, filter]);
  const changeStatus = async (job, status) => {
    try { await recruiterApi.updateJobStatus(job.id, status); toast(`Job status changed to ${label(status)}.`); jobs.reload(); }
    catch (error) { toast(getErrorMessage(error), 'error'); }
  };
  return <div className="page-stack"><SectionHeading eyebrow="Company roles" title="Job postings" description="Create a draft, review its details and publish when the role is ready." action={<Button onClick={() => navigate('/recruiter/jobs/new')}><Icon name="plus" size={16} /> New job</Button>} />
    <Card className="list-toolbar"><div className="toolbar-search"><Icon name="briefcase" /><span>{jobs.data?.totalElements ?? 0} roles in your company workspace</span></div><label className="filter-control"><Icon name="filter" /><select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter jobs by status"><option value="">All statuses</option>{JOB_STATUSES.map((status) => <option key={status} value={status}>{label(status)}</option>)}</select></label></Card>
    {jobs.loading ? <Loading /> : jobs.error ? <Card className="error-card"><p>{errorText(jobs.error)}</p><Button variant="outline" onClick={jobs.reload}>Try again</Button></Card> : records.length ? <Card className="table-card"><div className="table-scroll"><table className="data-table"><thead><tr><th>Role</th><th>Status</th><th>Location</th><th>Deadline</th><th>Actions</th></tr></thead><tbody>{records.map((job) => <tr key={job.id}><td><a className="table-main-link" href={`#/recruiter/jobs/${job.id}`}>{job.title}</a><span className="table-subtext">{job.department || job.category || 'Role'}</span></td><td><StatusBadge value={job.status} /></td><td>{job.location || '—'}</td><td>{dateLabel(job.applicationDeadline)}</td><td><div className="table-actions"><a className="text-link" href={`#/recruiter/jobs/${job.id}`}>Edit</a>{job.status === 'DRAFT' && <button className="text-button" type="button" onClick={() => changeStatus(job, 'PUBLISHED')}>Publish</button>}{job.status === 'PUBLISHED' && <button className="text-button" type="button" onClick={() => changeStatus(job, 'PAUSED')}>Pause</button>}{job.status === 'PAUSED' && <button className="text-button" type="button" onClick={() => changeStatus(job, 'PUBLISHED')}>Resume</button>}</div></td></tr>)}</tbody></table></div><div className="pagination"><span>Page {page + 1} of {Math.max(jobs.data?.totalPages ?? 1, 1)}</span><div><Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</Button><Button size="sm" variant="outline" disabled={page + 1 >= (jobs.data?.totalPages ?? 1)} onClick={() => setPage((value) => value + 1)}>Next</Button></div></div></Card> : <EmptyState title="No jobs in this view" description="Create a draft role to get started." action={<Button onClick={() => navigate('/recruiter/jobs/new')}>Create a job</Button>} />}
  </div>;
}

function JobForm({ initial, id }) {
  const toast = useToast();
  const [form, setForm] = useState(() => jobFormValues(initial));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const update = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.value }));
  useEffect(() => { if (initial) setForm(jobFormValues(initial)); }, [initial]);
  const save = async (event) => {
    event.preventDefault();
    setError(''); setBusy(true);
    try {
      const saved = id ? await recruiterApi.updateJob(id, jobPayload(form)) : await recruiterApi.createJob(jobPayload(form));
      toast(id ? 'Job details saved.' : 'Draft job created.');
      navigate(`/recruiter/jobs/${saved.id}`);
    } catch (requestError) { setError(getErrorMessage(requestError, 'Job could not be saved.')); }
    finally { setBusy(false); }
  };
  return <Card><form className="form-grid" onSubmit={save}>
    <h3 className="form-section-title full-span">Role basics</h3>
    <Field className="full-span" label="Job title" value={form.title} onChange={update('title')} required maxLength={180} />
    <Field label="Department" value={form.department} onChange={update('department')} maxLength={150} />
    <Field label="Category" value={form.category} onChange={update('category')} maxLength={100} />
    <SelectField label="Employment type" value={form.jobType} onChange={update('jobType')}>{JOB_TYPES.map((value) => <option key={value} value={value}>{label(value)}</option>)}</SelectField>
    <SelectField label="Work mode" value={form.workMode} onChange={update('workMode')}>{WORK_MODES.map((value) => <option key={value} value={value}>{label(value)}</option>)}</SelectField>
    <Field label="Location" value={form.location} onChange={update('location')} maxLength={200} />
    <Field label="Qualification" value={form.qualification} onChange={update('qualification')} maxLength={1000} />
    <TextAreaField className="full-span" label="Description" value={form.description} onChange={update('description')} maxLength={5000} rows={5} />
    <TextAreaField className="full-span" label="Responsibilities" value={form.responsibilities} onChange={update('responsibilities')} maxLength={5000} rows={4} />
    <TextAreaField className="full-span" label="Requirements" value={form.requirements} onChange={update('requirements')} maxLength={5000} rows={4} />
    <TextAreaField className="full-span" label="Benefits" value={form.benefits} onChange={update('benefits')} maxLength={3000} rows={3} />
    <h3 className="form-section-title full-span">Experience and compensation</h3>
    <Field label="Minimum experience (years)" type="number" min="0" value={form.experienceMin} onChange={update('experienceMin')} />
    <Field label="Maximum experience (years)" type="number" min="0" value={form.experienceMax} onChange={update('experienceMax')} />
    <Field label="Salary minimum" type="number" min="0" value={form.salaryMin} onChange={update('salaryMin')} />
    <Field label="Salary maximum" type="number" min="0" value={form.salaryMax} onChange={update('salaryMax')} />
    <Field label="Currency" value={form.currency} onChange={update('currency')} minLength={3} maxLength={10} />
    <Field label="Vacancies" type="number" min="1" value={form.vacancies} onChange={update('vacancies')} />
    <Field label="Application deadline" type="date" value={form.applicationDeadline} onChange={update('applicationDeadline')} />
    <Field label="Expected joining date" type="date" value={form.expectedJoiningDate} onChange={update('expectedJoiningDate')} />
    {error && <p className="form-error full-span" role="alert">{error}</p>}
    <p className="data-note full-span">The current job API does not include dedicated skill selectors or publication settings. New jobs are saved as drafts and can be published from the job list.</p>
    <div className="form-actions full-span"><Button variant="outline" onClick={() => navigate('/recruiter/jobs')}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? 'Saving…' : id ? 'Save job' : 'Save as draft'}</Button></div>
  </form></Card>;
}

export function CreateJobPage() {
  return <div className="page-stack"><a className="back-link" href="#/recruiter/jobs">← Job postings</a><SectionHeading eyebrow="New opportunity" title="Create a job draft" description="Add the details candidates need to make an informed decision." /><JobForm /></div>;
}

export function EditJobPage({ id }) {
  const toast = useToast();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);
  const load = () => {
    setLoading(true);
    recruiterApi.job(id).then(setJob).catch((requestError) => setError(getErrorMessage(requestError))).finally(() => setLoading(false));
  };
  useEffect(load, [id]);
  const changeStatus = async (status) => {
    setStatusBusy(true);
    try { const updated = await recruiterApi.updateJobStatus(id, status); setJob(updated); toast(`Job is now ${label(status).toLowerCase()}.`); }
    catch (requestError) { toast(getErrorMessage(requestError), 'error'); }
    finally { setStatusBusy(false); }
  };
  if (loading) return <Loading label="Loading job details…" />;
  if (error || !job) return <div className="page-stack"><Card className="error-card"><p>{error || 'Job not found.'}</p><Button variant="outline" onClick={load}>Try again</Button></Card></div>;
  return <div className="page-stack"><a className="back-link" href="#/recruiter/jobs">← Job postings</a><SectionHeading eyebrow="Company role" title={job.title} description={`${job.companyName} · ${label(job.status)}`} action={<StatusBadge value={job.status} />} />
    <div className="job-edit-actions"><span className="data-note">Changes are saved to the backend immediately.</span>{job.status === 'DRAFT' && <Button onClick={() => changeStatus('PUBLISHED')} disabled={statusBusy}>Publish job</Button>}{job.status === 'PUBLISHED' && <Button variant="outline" onClick={() => changeStatus('PAUSED')} disabled={statusBusy}>Pause job</Button>}{job.status === 'PAUSED' && <Button onClick={() => changeStatus('PUBLISHED')} disabled={statusBusy}>Resume job</Button>}{!['CLOSED', 'ARCHIVED'].includes(job.status) && <Button variant="quiet" onClick={() => changeStatus('CLOSED')} disabled={statusBusy}>Close job</Button>}</div>
    <JobForm key={job.id} initial={job} id={id} />
  </div>;
}

export function ApplicantsPage() {
  const [jobs, setJobs] = useState([]);
  const [jobId, setJobId] = useState('');
  const [page, setPage] = useState(0);
  const [applicants, setApplicants] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => { recruiterApi.jobs({ page: 0, size: 100 }).then((result) => { setJobs(result?.items ?? []); setJobId((current) => current || String(result?.items?.[0]?.id ?? '')); }).catch((requestError) => setError(getErrorMessage(requestError))); }, []);
  useEffect(() => {
    if (!jobId) { setLoading(false); return undefined; }
    let active = true;
    setLoading(true);
    recruiterApi.applicants(jobId, { page, size: 10 }).then((result) => { if (active) { setApplicants(result); setError(''); } })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError, 'Applicants could not be loaded.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [jobId, page]);
  const selectedJob = jobs.find((job) => String(job.id) === jobId);
  return <div className="page-stack"><SectionHeading eyebrow="Company hiring" title="Applicants" description="Review applications for roles in your active company membership." action={jobs.length > 0 && <label className="filter-control"><Icon name="briefcase" /><select value={jobId} onChange={(event) => { setJobId(event.target.value); setPage(0); }} aria-label="Choose a job">{jobs.map((job) => <option value={job.id} key={job.id}>{job.title}</option>)}</select></label>} />
    {!jobs.length && !error ? <EmptyState title="Create a job to see applicants" description="Applicants are available per company role after it is published." action={<Button onClick={() => navigate('/recruiter/jobs/new')}>Create a job</Button>} /> : loading ? <Loading label="Loading applicants…" /> : error ? <Card className="error-card"><p>{error}</p></Card> : applicants?.items?.length ? <Card className="table-card"><div className="applicant-context"><span className="company-mark">{selectedJob?.title?.slice(0, 1)}</span><span><strong>{selectedJob?.title}</strong><small>{selectedJob?.companyName}</small></span><StatusBadge value={selectedJob?.status} /></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Application</th><th>Status</th><th>Priority</th><th>Stage age</th><th /></tr></thead><tbody>{applicants.items.map((item) => <tr key={item.id}><td><a className="table-main-link" href={`#/recruiter/applicants/${item.id}`}>{item.candidateName || item.candidateEmail || item.id}</a><span className="table-subtext">{item.jobTitle} · {item.companyName}</span></td><td><StatusBadge value={item.status} /></td><td>{label(item.priority)}</td><td>{item.daysInCurrentStage} days</td><td><a className="text-link" href={`#/recruiter/applicants/${item.id}`}>Review <Icon name="arrow" size={13} /></a></td></tr>)}</tbody></table></div><div className="pagination"><span>{applicants.totalElements} applicants · Page {applicants.page + 1} of {Math.max(applicants.totalPages, 1)}</span><div><Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</Button><Button variant="outline" size="sm" disabled={page + 1 >= applicants.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button></div></div></Card> : <EmptyState title="No applications yet" description="New candidate applications for this role will appear here." />}
  </div>;
}

export function ApplicantDetailsPage({ id }) {
  const toast = useToast();
  const application = useResource(() => recruiterApi.application(id), `recruiter-application-${id}`);
  const [status, setStatus] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (application.data) setStatus(application.data.status); }, [application.data]);
  const save = async (event) => {
    event.preventDefault(); setBusy(true);
    try { await recruiterApi.updateApplicationStatus(id, status, notes); toast('Hiring status updated.'); application.reload(); }
    catch (error) { toast(getErrorMessage(error), 'error'); }
    finally { setBusy(false); }
  };
  if (application.loading) return <Loading label="Loading applicant details…" />;
  if (application.error) return <Card className="error-card"><p>{errorText(application.error)}</p></Card>;
  const data = application.data;
  return <div className="page-stack"><a className="back-link" href="#/recruiter/applicants">← Applicants</a><SectionHeading eyebrow="Internal application" title={`${data.jobTitle} · ${data.companyName}`} description={`${data.candidateName || data.candidateEmail} · submitted ${dateLabel(data.appliedDate)}`} action={<StatusBadge value={data.status} />} />
    <div className="detail-grid"><Card><div className="panel-heading"><div><span className="eyebrow">Hiring decision</span><h2>Update application stage</h2></div></div><form className="form-stack" onSubmit={save}><SelectField label="Status" value={status} onChange={(event) => setStatus(event.target.value)}>{HIRING_STATUSES.map((value) => <option key={value} value={value}>{label(value)}</option>)}</SelectField><TextAreaField label="Recruiter note" value={notes} onChange={(event) => setNotes(event.target.value)} rows={4} maxLength={1000} /><p className="data-note">Status changes are recorded by the backend. Candidate private notes and preparation content are not shown here.</p><Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save hiring stage'}</Button></form></Card><Card><span className="eyebrow">Application record</span><h2>Details available to your company</h2><dl className="detail-list"><div><dt>Candidate</dt><dd>{data.candidateName}</dd></div><div><dt>Email</dt><dd><a className="text-link" href={`mailto:${data.candidateEmail}`}>{data.candidateEmail}</a></dd></div><div><dt>Role</dt><dd>{data.jobTitle}</dd></div><div><dt>Company</dt><dd>{data.companyName}</dd></div><div><dt>Applied</dt><dd>{dateLabel(data.appliedDate)}</dd></div><div><dt>Status</dt><dd>{label(data.status)}</dd></div><div><dt>Priority</dt><dd>{label(data.priority)}</dd></div></dl></Card></div>
  </div>;
}

export function HiringPipelinePage() {
  const toast = useToast();
  const [jobs, setJobs] = useState([]);
  const [jobId, setJobId] = useState('');
  const [pipeline, setPipeline] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dragged, setDragged] = useState(null);
  const [busyId, setBusyId] = useState(null);
  useEffect(() => { recruiterApi.jobs({ page: 0, size: 100 }).then((result) => { setJobs(result?.items ?? []); setJobId(String(result?.items?.[0]?.id ?? '')); }).catch((requestError) => setError(getErrorMessage(requestError))); }, []);
  const load = async () => {
    if (!jobId) { setPipeline(null); setLoading(false); return; }
    setLoading(true);
    try { setPipeline(await recruiterApi.pipeline(jobId, { page: 0, size: 100 })); setError(''); }
    catch (requestError) { setError(getErrorMessage(requestError, 'Pipeline could not be loaded.')); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [jobId]);
  const changeStage = async (applicationId, status) => {
    setBusyId(applicationId);
    try { await recruiterApi.updateApplicationStatus(applicationId, status); toast(`Application moved to ${label(status)}.`); await load(); }
    catch (requestError) { toast(getErrorMessage(requestError), 'error'); }
    finally { setBusyId(null); setDragged(null); }
  };
  const stages = useMemo(() => HIRING_STATUSES.map((status) => ({ status, items: pipeline?.items?.filter((item) => item.status === status) ?? [] })), [pipeline]);
  return <div className="page-stack"><SectionHeading eyebrow="Role-based hiring" title="Hiring pipeline" description="Move internal applicants through the stages your hiring team uses." action={<label className="filter-control"><Icon name="briefcase" /><select value={jobId} onChange={(event) => setJobId(event.target.value)} aria-label="Choose a job">{jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}</select></label>} />
    {loading ? <Loading label="Loading pipeline…" /> : error ? <Card className="error-card"><p>{error}</p><Button variant="outline" onClick={load}>Try again</Button></Card> : !pipeline?.items?.length ? <EmptyState title="The pipeline is clear" description="Applications for this job will appear here when candidates apply." /> : <div className="pipeline-board recruiter-pipeline">{stages.map((stage) => <section key={stage.status} className={`pipeline-column ${dragged ? 'pipeline-drop-ready' : ''}`} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const appId = Number(event.dataTransfer.getData('text/plain')); if (appId && dragged?.id === appId) changeStage(appId, stage.status); }}><header><span>{label(stage.status)}</span><strong>{stage.items.length}</strong></header>{stage.items.length ? stage.items.map((item) => <article key={item.id} className="pipeline-card recruiter-pipeline-card" draggable onDragStart={(event) => { setDragged(item); event.dataTransfer.setData('text/plain', String(item.id)); }} onDragEnd={() => setDragged(null)}><a href={`#/recruiter/applicants/${item.id}`}><strong>{item.candidateName || item.candidateEmail || item.id}</strong><span>{item.jobTitle}</span></a><small>{item.daysInCurrentStage} days in stage</small><label className="stage-select"><span className="sr-only">Move application</span><select value={item.status} disabled={busyId === item.id} onChange={(event) => changeStage(item.id, event.target.value)}>{HIRING_STATUSES.map((value) => <option key={value} value={value}>{label(value)}</option>)}</select></label></article>) : <div className="pipeline-empty">Drop an application here</div>}</section>)}</div>}
    <p className="data-note">Drag an application card between stages, or use its status selector for keyboard-accessible updates.</p>
  </div>;
}

export function CompanyProfilePage() {
  const toast = useToast();
  const company = useResource(() => recruiterApi.company(), 'recruiter-company');
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (company.data) setForm({ name: company.data.name ?? '', industry: company.data.industry ?? '', description: company.data.description ?? '', website: company.data.website ?? '', logoUrl: company.data.logoUrl ?? '', companySize: company.data.companySize ?? '', location: company.data.location ?? '' });
    else if (company.error?.response?.status === 404) setForm({ name: '', industry: '', description: '', website: '', logoUrl: '', companySize: '', location: '' });
  }, [company.data, company.error]);
  const update = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const save = company.data?.id ? recruiterApi.updateCompany : recruiterApi.createCompany;
      await save(form); toast('Company profile saved.'); company.reload();
    } catch (requestError) { setError(getErrorMessage(requestError, 'Company profile could not be saved.')); }
    finally { setBusy(false); }
  };
  return <div className="page-stack narrow-page"><SectionHeading eyebrow="Your organization" title="Company profile" description="Maintain the public information attached to your roles." action={company.data?.verificationStatus && <StatusBadge value={company.data.verificationStatus} />} />
    {company.loading ? <Loading /> : company.error && company.error.response?.status !== 404 ? <Card className="error-card"><p>{errorText(company.error)}</p><p className="data-note">Company access depends on an active membership configured by the platform.</p></Card> : form && <Card><form className="form-grid" onSubmit={submit}><Field className="full-span" label="Company name" value={form.name} onChange={update('name')} maxLength={200} required /><Field label="Industry" value={form.industry} onChange={update('industry')} maxLength={150} /><Field label="Company size" value={form.companySize} onChange={update('companySize')} maxLength={50} /><Field className="full-span" label="Website" type="url" value={form.website} onChange={update('website')} maxLength={1000} /><Field className="full-span" label="Logo URL (optional)" type="url" value={form.logoUrl} onChange={update('logoUrl')} maxLength={1000} /><Field className="full-span" label="Location" value={form.location} onChange={update('location')} maxLength={200} /><TextAreaField className="full-span" label="Company description" value={form.description} onChange={update('description')} maxLength={5000} rows={5} />{error && <p className="form-error full-span">{error}</p>}<div className="form-actions full-span"><Button type="submit" disabled={busy}>{busy ? 'Saving…' : company.data?.id ? 'Save company profile' : 'Create company profile'}</Button></div></form></Card>}
  </div>;
}

export function RecruiterProfilePage() {
  const toast = useToast();
  const profile = useResource(() => profileApi.get(), 'recruiter-profile');
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (profile.data) setForm({ name: profile.data.name ?? '', avatarUrl: profile.data.avatarUrl ?? '', phone: profile.data.phone ?? '', education: profile.data.education ?? '', skills: profile.data.skills ?? '', bio: profile.data.bio ?? '', timezone: profile.data.timezone ?? 'UTC' }); }, [profile.data]);
  const update = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault(); setBusy(true);
    try { await profileApi.update(form); toast('Profile saved.'); profile.reload(); }
    catch (error) { toast(getErrorMessage(error), 'error'); }
    finally { setBusy(false); }
  };
  return <div className="page-stack narrow-page"><SectionHeading eyebrow="Account details" title="Recruiter profile" description="Update the profile details associated with your account." />
    {profile.loading ? <Loading /> : profile.error ? <Card className="error-card"><p>{errorText(profile.error)}</p></Card> : form && <Card><form className="form-grid" onSubmit={submit}><Field className="full-span" label="Name" value={form.name} onChange={update('name')} required maxLength={120} /><Field label="Phone" value={form.phone} onChange={update('phone')} maxLength={30} /><Field label="Education" value={form.education} onChange={update('education')} maxLength={200} /><TextAreaField className="full-span" label="Skills" value={form.skills} onChange={update('skills')} rows={3} /><TextAreaField className="full-span" label="About you" value={form.bio} onChange={update('bio')} rows={4} /><Field className="full-span" label="Time zone" value={form.timezone} onChange={update('timezone')} required maxLength={60} /><div className="form-actions full-span"><Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</Button></div></form></Card>}
  </div>;
}

export default function RecruiterFeature({ page, params }) {
  const pages = { RecruiterDashboardPage, ManageJobsPage, CreateJobPage, EditJobPage, ApplicantsPage, ApplicantDetailsPage, HiringPipelinePage, CompanyProfilePage, RecruiterProfilePage };
  const Page = pages[page];
  return Page ? <Page {...params} /> : null;
}

