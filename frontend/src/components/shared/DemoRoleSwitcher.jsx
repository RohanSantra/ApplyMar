import { useState } from 'react';
import { useAuth } from '../../app/auth-context.jsx';
import { navigate } from '../../app/router.js';
import { getErrorMessage } from '../../api/client.js';
import { Button, Modal } from '../ui.jsx';
import { CaptchaWidget } from '../forms/CaptchaWidget.jsx';

export function DemoRoleSwitcher() {
  const { user, demoAccess, signInDemo, authConfig } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestedRole, setRequestedRole] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaVersion, setCaptchaVersion] = useState(0);
  if (!demoAccess) return null;
  const selected = demoAccess.accounts.find((account) => account.email === user?.email)?.role || '';
  const authenticate = async (role, token = '') => {
    if (!role) return;
    setBusy(true);
    setError('');
    try {
      const signedIn = await signInDemo(role, token);
      setRequestedRole('');
      navigate(signedIn.roles?.includes('ADMIN') ? '/admin/dashboard' : signedIn.roles?.includes('RECRUITER') ? '/recruiter/dashboard' : '/candidate/dashboard');
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not switch demo accounts.'));
    } finally {
      setBusy(false);
      setCaptchaVersion((value) => value + 1);
    }
  };
  const switchRole = (event) => {
    setError('');
    if (authConfig?.captchaProvider === 'NONE') authenticate(event.target.value);
    else { setCaptchaToken(''); setRequestedRole(event.target.value); }
  };
  return <div className="demo-switch-control">
    <label className="mock-switcher"><span>Demo as</span><select aria-label="Switch demo role" value={selected} disabled={busy || !authConfig} onChange={switchRole}>
      <option value="" disabled>Select a role</option>
      {demoAccess.accounts.map((account) => <option key={account.role} value={account.role}>{account.label}</option>)}
    </select></label>
    {error && !requestedRole && <span className="form-error demo-switch-error" role="alert">{error}</span>}
    {requestedRole && <Modal title={`Open ${demoAccess.accounts.find((account) => account.role === requestedRole)?.label.toLowerCase()} workspace`} onClose={() => { if (!busy) setRequestedRole(''); }}>
      <form className="form-stack" onSubmit={(event) => { event.preventDefault(); authenticate(requestedRole, captchaToken); }}>
        <p className="muted">Complete a quick verification to switch demo accounts.</p>
        <CaptchaWidget resetKey={captchaVersion} onTokenChange={setCaptchaToken} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <Button type="submit" disabled={busy || !captchaToken}>{busy ? 'Opening workspace...' : 'Continue'}</Button>
      </form>
    </Modal>}
  </div>;
}
