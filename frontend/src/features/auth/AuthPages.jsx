import { useEffect, useState } from 'react';
import brand from '../../assets/applymar.svg';
import { CaptchaWidget } from '../../components/forms/CaptchaWidget.jsx';
import { Button, Field, Icon, PasswordField } from '../../components/ui.jsx';
import { AuthStory } from './AuthStory.jsx';
import { API_BASE_URL, getErrorMessage, mockMode } from '../../api/client.js';
import { useAuth } from '../../app/auth-context.jsx';
import { navigate } from '../../app/router.js';

function PublicHeader() {
  return <header className="public-header"><a className="brand-lockup" href="#/"><img src={brand} alt="" /><span>applymar<small>CAREERS, ORGANIZED</small></span></a><nav><a href="#/jobs">Explore jobs</a><a href="#/login">Sign in</a><a className="button button-primary button-sm" href="#/register">Create account</a></nav></header>;
}

export function LoginPage() {
  const { signIn, signInDemo, demoAccess, authConfig } = useAuth();
  const [form, setForm] = useState({ email: '', password: '', captchaToken: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [captchaVersion, setCaptchaVersion] = useState(0);
  const [selectedDemo, setSelectedDemo] = useState(null);
  const captchaRequired = authConfig?.captchaProvider !== 'NONE';
  const update = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const signedIn = await signIn(form);
      navigate(signedIn.roles?.includes('ADMIN') ? '/admin/dashboard' : signedIn.roles?.includes('RECRUITER') ? '/recruiter/dashboard' : '/candidate/dashboard');
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Sign in could not be completed.'));
    } finally {
      setBusy(false);
      setCaptchaVersion((value) => value + 1);
    }
  };
  const googleLogin = () => {
    if (mockMode) {
      setError('Google sign-in is not available in development mock mode.');
      return;
    }
    window.location.assign(`${API_BASE_URL}/oauth2/authorization/google`);
  };
  const demoLogin = async (account) => {
    setForm((current) => ({ ...current, email: account.email, password: demoAccess.password }));
    setSelectedDemo(account);
    setError('');
    if (!authConfig || (captchaRequired && !form.captchaToken)) {
      document.querySelector('.verification-card input, .captcha-wrap')?.focus();
      return;
    }
    setBusy(true);
    try {
      const signedIn = await signInDemo(account.role, form.captchaToken);
      navigate(signedIn.roles?.includes('ADMIN') ? '/admin/dashboard' : signedIn.roles?.includes('RECRUITER') ? '/recruiter/dashboard' : '/candidate/dashboard');
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Demo sign-in could not be completed.'));
    } finally {
      setBusy(false);
      setCaptchaVersion((value) => value + 1);
    }
  };
  return <div className="auth-page">
    <PublicHeader />
    <main className="auth-layout">
      <AuthStory />
      <section className="auth-card">
        <span className="eyebrow">Welcome back</span><h2>Sign in to ApplyMar</h2><p className="muted">Use your email and password to continue.</p>
        <form onSubmit={submit} className="form-stack">
          <Field label="Email address" type="email" autoComplete="email" value={form.email} onChange={update('email')} required />
          <PasswordField autoComplete="current-password" value={form.password} onChange={update('password')} required />
          <CaptchaWidget resetKey={captchaVersion} onTokenChange={(captchaToken) => setForm((current) => ({ ...current, captchaToken }))} />
          {selectedDemo && <p className="demo-selected" role="status"><Icon name="check" size={15} />{selectedDemo.label} selected. {captchaRequired && !form.captchaToken ? 'Complete the check above to continue.' : 'Your demo workspace is ready to open.'}</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <Button type="submit" disabled={busy || !authConfig || (captchaRequired && !form.captchaToken)}>{busy ? 'Signing in…' : selectedDemo ? `Open ${selectedDemo.label.toLowerCase()} workspace` : 'Sign in'} <Icon name="arrow" size={16} /></Button>
        </form>
        {authConfig?.googleEnabled && <><div className="auth-divider"><span>or</span></div><Button variant="outline" className="google-button" onClick={googleLogin}><span className="google-mark">G</span>Continue with Google</Button></>}
        <p className="auth-foot">New to ApplyMar? <a href="#/register">Create an account</a></p>
        {demoAccess && <section className="demo-access" aria-label="Demo sign-in">
          <div className="demo-access-heading"><strong>Take a look around</strong><span className="soft-tag">Demo access</span></div>
          <p className="muted">Choose your workspace. Sample data is already waiting.</p>
          <div className="demo-role-buttons">{demoAccess.accounts.map((account) => <button key={account.role} type="button" className={`demo-role-card ${selectedDemo?.role === account.role ? 'selected' : ''}`} disabled={busy} onClick={() => demoLogin(account)} title={account.email}><span className={`demo-role-icon role-${account.role.toLowerCase()}`}><Icon name={account.role === 'ADMIN' ? 'shield' : account.role === 'CANDIDATE' ? 'user' : account.role === 'RECRUITER' ? 'briefcase' : 'clock'} size={18} /></span><span><strong>{account.label}</strong><small>{({ CANDIDATE: 'Find your next move', RECRUITER: 'Build your team', ADMIN: 'Keep things running', PENDING_RECRUITER: 'Explore approvals' })[account.role]}</small></span><Icon name="arrow" size={14} /></button>)}</div>
          <p className="demo-hint">Shared demo password: <code>{demoAccess.password}</code></p>
        </section>}
        {mockMode && <p className="demo-hint">Mock mode is active. Use any email and password to preview a role workspace.</p>}
      </section>
    </main>
    <footer className="public-footer"><span>© {new Date().getFullYear()} ApplyMar</span><span>Thoughtful tools for the next step.</span></footer>
  </div>;
}

export function RegisterPage() {
  const { register, authConfig } = useAuth();
  const [role, setRole] = useState(() => new URLSearchParams(window.location.hash.split('?')[1]).get('role') === 'RECRUITER' ? 'RECRUITER' : 'CANDIDATE');
  const [form, setForm] = useState({ name: '', email: '', password: '', companyName: '', jobTitle: '', captchaToken: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [captchaVersion, setCaptchaVersion] = useState(0);
  const update = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      await register(role, form);
      setSuccess(role === 'RECRUITER'
        ? 'Your recruiter request has been submitted. Sign in to check its status after your account is created.'
        : 'Your candidate account has been created. Sign in to continue.');
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Registration could not be completed.'));
    } finally {
      setBusy(false);
      setCaptchaVersion((value) => value + 1);
    }
  };
  return <div className="auth-page">
    <PublicHeader />
    <main className="auth-layout register-layout">
      <AuthStory register />
      <section className="auth-card">
        <span className="eyebrow">Create your account</span><h2>Get started</h2>
        <form onSubmit={submit} className="form-stack">
          <div className="registration-roles" role="group" aria-label="Choose your account type">{['CANDIDATE', 'RECRUITER'].map((value) => <button key={value} type="button" aria-pressed={role === value} className={role === value ? 'selected' : ''} onClick={() => setRole(value)}><Icon name={value === 'CANDIDATE' ? 'user' : 'briefcase'} size={17} />{value === 'CANDIDATE' ? "I'm looking for work" : "I'm hiring"}</button>)}</div>
          <Field label="Full name" autoComplete="name" value={form.name} onChange={update('name')} maxLength={120} required />
          <Field label="Email address" type="email" autoComplete="email" value={form.email} onChange={update('email')} required />
          <PasswordField autoComplete="new-password" value={form.password} onChange={update('password')} minLength={8} maxLength={100} required hint="Use at least 8 characters. A mix of words, numbers, and symbols works well." />
          {role === 'RECRUITER' && <>
            <Field label="Company name" value={form.companyName} onChange={update('companyName')} maxLength={200} required />
            <Field label="Your job title (optional)" value={form.jobTitle} onChange={update('jobTitle')} maxLength={150} />
            <p className="approval-note">Recruiter access is reviewed by the platform team before jobs and applicant tools become available.</p>
          </>}
          <CaptchaWidget resetKey={captchaVersion} onTokenChange={(captchaToken) => setForm((current) => ({ ...current, captchaToken }))} />
          {error && <p className="form-error" role="alert">{error}</p>}
          {success && <p className="form-success" role="status">{success} <a href="#/login">Go to sign in</a></p>}
          <Button type="submit" disabled={busy || !authConfig || (authConfig.captchaProvider !== 'NONE' && !form.captchaToken)}>{busy ? 'Creating account…' : role === 'RECRUITER' ? 'Request recruiter access' : 'Create candidate account'} <Icon name="arrow" size={16} /></Button>
        </form>
        <p className="auth-foot">Already have an account? <a href="#/login">Sign in</a></p>
        <p className="auth-foot admin-note">Platform administrator accounts are provisioned securely and cannot be registered here.</p>
      </section>
    </main>
  </div>;
}

export function OAuthSuccessPage() {
  const { user, loading, dashboardPath } = useAuth();
  useEffect(() => {
    if (!loading && user) navigate(dashboardPath, true);
    else if (!loading && !user) navigate('/login', true);
  }, [loading, user, dashboardPath]);
  return <main className="page-loading"><span className="spinner" />Completing Google sign-in…</main>;
}

export function OAuthErrorPage() {
  return <main className="oauth-error"><span className="eyebrow">Google sign-in</span><h1>We couldn’t complete that sign-in.</h1><p>Try again or sign in with your email and password.</p><div><a className="button button-primary" href="#/login">Back to sign in</a><a className="button button-outline" href="#/">Return home</a></div></main>;
}

export default function AuthFeature({ page, params }) {
  const pages = { LoginPage, RegisterPage, OAuthSuccessPage, OAuthErrorPage };
  const Page = pages[page];
  return Page ? <Page {...params} /> : null;
}
