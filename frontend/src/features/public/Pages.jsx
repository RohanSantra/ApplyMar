import { useEffect, useState } from 'react';
import brand from '../../assets/applymar.svg';
import { publicApi, candidateApi } from '../../api/services.js';
import { getErrorMessage } from '../../api/client.js';
import { useAuth } from '../../app/auth-context.jsx';
import { currentPath, navigate } from '../../app/router.js';
import { useToast } from '../../components/feedback/ToastProvider.jsx';
import { Button, Card, EmptyState, Field, Icon, Loading, SectionHeading, StatusBadge } from '../../components/ui.jsx';

function PublicNav() {
  const { user, dashboardPath } = useAuth();
  const goToHowItWorks = (event) => {
    event.preventDefault();
    if (currentPath() !== '/') {
      navigate('/');
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })));
      return;
    }
    document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
  };
  return <header className="public-header">
    <a className="brand-lockup" href="#/"><img src={brand} alt="" /><span>applymar<small>CAREERS, ORGANIZED</small></span></a>
    <nav><a href="#/jobs">Find a job</a><a href="#how-it-works" onClick={goToHowItWorks}>How it works</a>{user ? <a className="button button-primary button-sm" href={`#${dashboardPath}`}>Open workspace <Icon name="arrow" size={15} /></a> : <><a href="#/login">Sign in</a><a className="button button-primary button-sm" href="#/register">Get started</a></>}</nav>
  </header>;
}

function formatSalary(job) {
  if (job.salaryMin == null && job.salaryMax == null) return 'Compensation not listed';
  const currency = job.currency || 'USD';
  const format = (amount) => new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
  if (job.salaryMin != null && job.salaryMax != null) return `${format(job.salaryMin)} – ${format(job.salaryMax)}`;
  return format(job.salaryMin ?? job.salaryMax);
}

export function JobCard({ job, action }) {
  return <Card className="job-card">
    <div className="job-card-top"><div className="company-mark" aria-hidden="true">{job.companyName?.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase() || 'AM'}</div><div className="job-card-info"><a href={`#/jobs/${job.id}`} className="job-title-link">{job.title}</a><span>{job.companyName}</span></div><button className="icon-button job-more" type="button" aria-label="View job" onClick={() => navigate(`/jobs/${job.id}`)}><Icon name="arrow" size={17} /></button></div>
    <div className="job-meta"><span><Icon name="briefcase" size={15} />{String(job.jobType ?? '').replaceAll('_', ' ')}</span><span><Icon name="search" size={15} />{String(job.workMode ?? '').replaceAll('_', ' ')}</span><span>{job.location || 'Location not listed'}</span></div>
    <p className="job-card-summary">{job.description || 'The employer has not added a description yet.'}</p>
    <div className="job-card-bottom"><span className="job-salary">{formatSalary(job)}</span>{action ?? <a href={`#/jobs/${job.id}`} className="text-link">View role <Icon name="arrow" size={14} /></a>}</div>
  </Card>;
}

export function JobExplorer({ title = 'Find work that fits.', description = 'Explore roles shared by verified employers.', compact = false, initialSearch = '' }) {
  const [search, setSearch] = useState(initialSearch);
  const [page, setPage] = useState(0);
  const [workMode, setWorkMode] = useState('');
  const [jobType, setJobType] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const data = await publicApi.jobs({ page, size: 9, search: search.trim() || undefined, workMode: workMode || undefined, jobType: jobType || undefined, sort: 'publishedAt' }, { signal: controller.signal });
        if (active) setResult(data);
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError, 'Could not load published jobs.'));
      } finally {
        if (active) setLoading(false);
      }
    }, search ? 280 : 0);
    return () => { active = false; window.clearTimeout(timer); controller.abort(); };
  }, [page, search, workMode, jobType]);
  return <section className={`job-explorer ${compact ? 'job-explorer-compact' : ''}`}>
    <SectionHeading eyebrow="Published opportunities" title={title} description={description} />
    <div className="job-search-bar"><Icon name="search" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} aria-label="Search jobs" placeholder="Search role, company or location" /><Button variant="outline" onClick={() => setSearch(search.trim())}>Search</Button></div>
    <div className="job-explorer-filters"><div className="job-mode-filters" role="group" aria-label="Filter by work mode">{[['', 'All roles'], ['REMOTE', 'Remote'], ['HYBRID', 'Hybrid'], ['ONSITE', 'On-site']].map(([value, name]) => <button key={value} type="button" className={workMode === value ? 'selected' : ''} aria-pressed={workMode === value} onClick={() => { setWorkMode(value); setPage(0); }}>{name}</button>)}</div><label className="job-type-filter"><Icon name="briefcase" size={15} /><span className="sr-only">Employment type</span><select value={jobType} onChange={(event) => { setJobType(event.target.value); setPage(0); }}><option value="">All employment types</option><option value="FULL_TIME">Full time</option><option value="PART_TIME">Part time</option><option value="CONTRACT">Contract</option><option value="INTERNSHIP">Internship</option></select></label></div>
    {loading ? <Loading label="Finding open roles…" /> : error ? <Card className="error-card"><Icon name="spark" /><div><strong>Jobs couldn’t be loaded</strong><p>{error}</p></div></Card> : result?.items?.length ? <>
      <div className="job-grid">{result.items.map((job) => <JobCard key={job.id} job={job} />)}</div>
      <div className="pagination"><span>Page {(result.page ?? page) + 1} of {Math.max(result.totalPages ?? 1, 1)} · {result.totalElements ?? result.items.length} roles</span><div><Button variant="outline" size="sm" disabled={page <= 0} onClick={() => setPage((value) => value - 1)}>Previous</Button><Button variant="outline" size="sm" disabled={page + 1 >= (result.totalPages ?? 1)} onClick={() => setPage((value) => value + 1)}>Next</Button></div></div>
    </> : <EmptyState title="No published jobs yet" description={search ? 'Try another search. New roles appear here when an employer publishes them.' : 'Verified employers will appear here as roles are published.'} />}
  </section>;
}

export function LandingPage() {
  const { user, dashboardPath } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [jobTotal, setJobTotal] = useState(0);
  const [companies, setCompanies] = useState([]);
  const [status, setStatus] = useState('loading');
  useEffect(() => {
    let active = true;
    publicApi.jobs({ page: 0, size: 100, sort: 'publishedAt' }).then((result) => {
      if (active) { setJobs((result?.items ?? []).slice(0, 3)); setJobTotal(result?.totalElements ?? 0); setCompanies([...new Set((result?.items ?? []).map((job) => job.companyName))].slice(0, 4)); setStatus('ready'); }
    }).catch(() => { if (active) setStatus('unavailable'); });
    return () => { active = false; };
  }, []);
  const [query, setQuery] = useState('');
  const goSearch = (event) => {
    event.preventDefault();
    navigate(`/jobs${query.trim() ? `?search=${encodeURIComponent(query.trim())}` : ''}`);
  };
  return <div className="public-site">
    <PublicNav />
    <main>
      <section className="hero-section">
        <div className="hero-copy"><span className="eyebrow"><span className="eyebrow-dot" />A clearer path to your next role</span><h1>Make your next move <em>feel like yours.</em></h1><p>Discover thoughtful opportunities and keep every application, preparation task and conversation in one calm workspace.</p>
          <form className="hero-search" onSubmit={goSearch}><Icon name="search" /><input aria-label="Search jobs" placeholder="Job title, company or location" value={query} onChange={(event) => setQuery(event.target.value)} /><Button type="submit">Explore jobs <Icon name="arrow" size={16} /></Button></form>
          <div className="hero-trust"><span className="avatar-stack"><i>J</i><i>A</i><i>M</i></span><span>Tools for a more intentional search</span></div>
        </div>
        <div className="hero-art" aria-label="A preview of an organized job search" role="img">
          <div className="art-glow" /><div className="art-window">
            <div className="art-window-head"><span className="window-dots"><i /><i /><i /></span><span>My job search</span><span className="art-live">Illustrative preview</span></div>
            <div className="art-window-body"><div className="art-small-label">YOUR MOMENTUM</div><div className="art-progress"><strong>In motion</strong><span>Applications, preparation and conversations</span><div className="progress-track"><i /></div></div>
              <div className="art-list"><div><span className="mini-logo">N</span><span><b>Product Designer</b><small>Northstar Labs</small></span><StatusBadge value="INTERVIEW" /></div><div><span className="mini-logo mini-lilac">C</span><span><b>Frontend Engineer</b><small>Cedar Health</small></span><StatusBadge value="SHORTLISTED" /></div><div><span className="mini-logo mini-sand">H</span><span><b>Design Systems</b><small>Harbour Studio</small></span><StatusBadge value="APPLIED" /></div></div>
            </div>
          </div>
          <div className="art-note"><span className="note-icon"><Icon name="check" size={16} /></span><span><b>One interview, well prepared</b><small>Your checklist is ready</small></span></div>
        </div>
      </section>

      {companies.length > 0 && <section className="opportunity-ribbon" aria-label="Employers with open roles"><span>Good teams.<br />Fresh possibilities.</span><div>{companies.map((company) => <strong key={company}>{company}</strong>)}</div><small>{jobTotal} open opportunities <Icon name="arrow" size={12} /></small></section>}
      <section className="featured-section">
        <div className="section-heading"><div><span className="eyebrow">Good work starts with a good fit</span><h2>Recent opportunities</h2><p>Roles employers have made available to explore.</p></div><a className="text-link" href="#/jobs">Browse all jobs <Icon name="arrow" size={15} /></a></div>
        {status === 'loading' ? <Loading label="Loading recent roles…" /> : status === 'unavailable' ? <div className="quiet-note">Recent jobs are unavailable right now. You can still search the public listings.</div> : jobs.length ? <div className="job-grid">{jobs.map((job) => <JobCard key={job.id} job={job} />)}</div> : <EmptyState title="The next opportunity is on its way" description="There are no verified, published roles to show right now." />}
      </section>

      <section className="how-section" id="how-it-works"><div className="section-heading centered"><span className="eyebrow">Simple by design</span><h2>Keep the process in perspective.</h2><p>Small, useful steps for candidates and the teams hiring them.</p></div><div className="how-grid">
        <Card><span className="step-number">01</span><div className="feature-icon"><Icon name="search" /></div><h3>Find your fit</h3><p>Explore current roles and keep the details that matter close at hand.</p></Card>
        <Card><span className="step-number">02</span><div className="feature-icon"><Icon name="briefcase" /></div><h3>Stay organized</h3><p>Track applications, prepare for conversations and know what’s next.</p></Card>
        <Card><span className="step-number">03</span><div className="feature-icon"><Icon name="users" /></div><h3>Hire with clarity</h3><p>Recruiters get a focused view of roles, applicants and hiring stages.</p></Card>
      </div></section>
      <section className="role-section"><SectionHeading eyebrow="Different journeys. One connected place." title="Built around your next step." description="Find focus, keep conversations moving, and make every opportunity count." /><div className="how-grid"><Card><span className="feature-icon"><Icon name="user" /></span><h3>A search that feels manageable</h3><p>Save the roles you love, track every application, and walk into your next interview prepared.</p><a className="text-link" href={user ? `#${dashboardPath}` : '#/register'}>Find your workspace <Icon name="arrow" size={14} /></a></Card><Card><span className="feature-icon"><Icon name="users" /></span><h3>A thoughtful way to build a team</h3><p>Publish opportunities, review real candidates, and keep hiring decisions moving with a shared pipeline.</p><a className="text-link" href={user ? `#${dashboardPath}` : '#/register?role=RECRUITER'}>Start hiring <Icon name="arrow" size={14} /></a></Card><Card><span className="feature-icon"><Icon name="shield" /></span><h3>Clarity at every step</h3><p>Verified companies, account reviews, and useful notifications keep everyone connected to the process.</p><a className="text-link" href="#/jobs">Explore opportunities <Icon name="arrow" size={14} /></a></Card></div></section>
      <section className="cta-section"><div><span className="eyebrow">Ready when you are</span><h2>A little more clarity goes a long way.</h2><p>Create a free account and make the next step easier to see.</p></div>{user ? <a className="button button-primary" href={`#${dashboardPath}`}>Go to your workspace <Icon name="arrow" size={16} /></a> : <a className="button button-primary" href="#/register">Get started <Icon name="arrow" size={16} /></a>}</section>
    </main>
    <footer className="public-footer"><a className="brand-lockup" href="#/"><img src={brand} alt="" /><span>applymar<small>CAREERS, ORGANIZED</small></span></a><span>Designed for the people behind every next step.</span><a href="#/jobs">Explore opportunities</a></footer>
  </div>;
}

export function JobsPage() {
  const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
  return <div className="public-site"><PublicNav /><main className="public-content"><JobExplorer initialSearch={params.get('search') || ''} /></main><footer className="public-footer"><a href="#/">ApplyMar</a><span>Public job listings from verified employers.</span></footer></div>;
}

export function JobDetailsPage({ id }) {
  const { user } = useAuth();
  const toast = useToast();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applying, setApplying] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedStatusLoading, setSavedStatusLoading] = useState(false);
  const [savedStatusError, setSavedStatusError] = useState('');
  const isCandidate = user?.roles?.includes('CANDIDATE');
  useEffect(() => {
    let active = true;
    publicApi.job(id).then((data) => { if (active) { setJob(data); setError(''); } })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError, 'This job could not be loaded.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);
  useEffect(() => {
    if (!isCandidate) {
      setSavedStatusLoading(false);
      return undefined;
    }
    let active = true;
    setSavedStatusLoading(true);
    candidateApi.savedJobs({ page: 0, size: 100 }).then((page) => {
      if (active) {
        setSaved(page?.items?.some((item) => item.id === Number(id)) ?? false);
        setSavedStatusError('');
      }
    }).catch((requestError) => {
      if (active) setSavedStatusError(getErrorMessage(requestError, 'Saved-job status could not be loaded.'));
    }).finally(() => { if (active) setSavedStatusLoading(false); });
    return () => { active = false; };
  }, [id, isCandidate]);

  const apply = async () => {
    if (!user) { navigate('/login'); return; }
    if (!isCandidate) { toast('Only candidate accounts can apply to published jobs.', 'error'); return; }
    setApplying(true);
    try {
      const application = await candidateApi.applyToJob(id);
      toast('Application submitted. Your application workspace is ready.');
      navigate(`/candidate/applications/${application.id}`);
    } catch (requestError) {
      toast(getErrorMessage(requestError, 'Application could not be submitted.'), 'error');
    } finally { setApplying(false); }
  };
  const toggleSaved = async () => {
    if (!user) { navigate('/login'); return; }
    if (!isCandidate) { toast('Job saving is available to candidate accounts.', 'error'); return; }
    setSaving(true);
    try {
      if (saved) await candidateApi.unsaveJob(id);
      else await candidateApi.saveJob(id);
      setSaved(!saved);
      setSavedStatusError('');
      toast(saved ? 'Removed from saved jobs.' : 'Saved for later.');
    } catch (requestError) { toast(getErrorMessage(requestError), 'error'); }
    finally { setSaving(false); }
  };

  return <div className="public-site"><PublicNav /><main className="public-content">
    <a href="#/jobs" className="back-link">← Back to jobs</a>
    {loading ? <Loading label="Loading job details…" /> : error ? <Card className="error-card"><h2>Job unavailable</h2><p>{error}</p></Card> : job && <div className="job-detail-layout">
      <article className="job-detail-main">
        <Card className="job-detail-hero"><div className="job-detail-brand"><div className="company-mark company-mark-large">{job.companyName?.slice(0, 1) ?? 'A'}</div><div><span className="eyebrow">{job.companyName}</span><h1>{job.title}</h1><p>{job.location || 'Location not listed'} · {String(job.workMode ?? '').replaceAll('_', ' ').toLowerCase()}</p></div></div>
          <div className="job-detail-tags"><StatusBadge value={job.jobType} /><StatusBadge value={job.workMode} />{job.department && <span className="soft-tag">{job.department}</span>}</div>
          <div className="job-detail-actions"><Button onClick={apply} disabled={applying || !isCandidate && !!user}>{applying ? 'Submitting…' : 'Apply to this role'} <Icon name="arrow" size={16} /></Button><Button variant="outline" onClick={toggleSaved} disabled={saving || savedStatusLoading}>{saved ? 'Saved' : 'Save role'} <Icon name="bookmark" size={16} /></Button></div>
          {savedStatusError && isCandidate && <p className="inline-error" role="status">{savedStatusError}</p>}
          {user && !isCandidate && <p className="quiet-note">Switch to a candidate account to apply or save roles.</p>}
        </Card>
        <Card className="job-description"><h2>About the role</h2><p>{job.description || 'No description has been provided.'}</p>
          {job.responsibilities && <><h3>What you’ll do</h3><p className="preserve-lines">{job.responsibilities}</p></>}
          {job.requirements && <><h3>What you’ll bring</h3><p className="preserve-lines">{job.requirements}</p></>}
          {job.qualification && <><h3>Education</h3><p>{job.qualification}</p></>}
          {job.benefits && <><h3>Benefits</h3><p className="preserve-lines">{job.benefits}</p></>}
        </Card>
      </article>
      <aside className="job-detail-aside"><Card><h3>Role overview</h3><dl className="detail-list">
        <div><dt>Employment</dt><dd>{String(job.jobType ?? 'Not specified').replaceAll('_', ' ')}</dd></div>
        <div><dt>Work mode</dt><dd>{String(job.workMode ?? 'Not specified').replaceAll('_', ' ')}</dd></div>
        <div><dt>Experience</dt><dd>{job.experienceMin ?? 0}{job.experienceMax ? `–${job.experienceMax}` : '+'} years</dd></div>
        <div><dt>Compensation</dt><dd>{formatSalary(job)}</dd></div>
        <div><dt>Openings</dt><dd>{job.vacancies ?? 'Not specified'}</dd></div>
        <div><dt>Apply by</dt><dd>{job.applicationDeadline ? new Date(`${job.applicationDeadline}T00:00:00`).toLocaleDateString() : 'Not specified'}</dd></div>
      </dl></Card><Card className="privacy-card"><span className="feature-icon"><Icon name="check" /></span><h3>Thoughtful by default</h3><p>Your application details are shared with the hiring company only when you apply.</p></Card></aside>
    </div>}
  </main></div>;
}

export default function PublicFeature({ page, params }) {
  const pages = { LandingPage, JobsPage, JobDetailsPage };
  const Page = pages[page];
  return Page ? <Page {...params} /> : null;
}

