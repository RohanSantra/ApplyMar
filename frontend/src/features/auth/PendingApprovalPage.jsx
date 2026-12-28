import { useState } from 'react';
import { getErrorMessage } from '../../api/client.js';
import { useAuth } from '../../app/auth-context.jsx';
import { navigate } from '../../app/router.js';
import { Button, Icon } from '../../components/ui.jsx';

export function PendingApprovalPage() {
  const { user, refresh, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const checkStatus = async () => {
    setBusy(true);
    setError('');
    try { await refresh(); } catch (requestError) { setError(getErrorMessage(requestError)); }
    finally { setBusy(false); }
  };
  return <section className="pending-page">
    <div className="pending-icon"><Icon name="clock" size={24} /></div>
    <span className="eyebrow">Recruiter access</span>
    <h1>Your request is being reviewed.</h1>
    <p>Thanks, {user?.name?.split(' ')[0]}. Job publishing and applicant tools unlock after an administrator approves your account.</p>
    <div className="pending-status"><span>Approval status</span><strong>{String(user?.approvalStatus ?? 'PENDING_APPROVAL').replaceAll('_', ' ')}</strong></div>
    {error && <p className="form-error">{error}</p>}
    <div className="pending-actions"><Button variant="outline" onClick={checkStatus} disabled={busy}>{busy ? 'Checking…' : 'Check status'}</Button><Button variant="quiet" onClick={async () => { await signOut(); navigate('/'); }}>Sign out</Button></div>
  </section>;
}
