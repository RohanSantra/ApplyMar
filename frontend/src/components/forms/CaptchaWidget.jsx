import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../app/auth-context.jsx';
import { authApi } from '../../api/services.js';
import { getErrorMessage } from '../../api/client.js';
import { Icon } from '../ui.jsx';

let scriptPromise;

function loadRecaptcha() {
  if (window.grecaptcha) return Promise.resolve(window.grecaptcha);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-applymar-recaptcha]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.grecaptcha), { once: true });
        existing.addEventListener('error', reject, { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://www.google.com/recaptcha/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.dataset.applymarRecaptcha = 'true';
      script.onload = () => resolve(window.grecaptcha);
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

let pendingChallenge;
function loadChallenge() {
  if (!pendingChallenge) pendingChallenge = authApi.captcha().finally(() => { pendingChallenge = null; });
  return pendingChallenge;
}

export function CaptchaWidget({ onTokenChange, resetKey = 0 }) {
  const { authConfig, authConfigError, loadAuthConfig } = useAuth();
  if (authConfigError) return <div className="verification-card verification-error" role="alert"><Icon name="shield" /><p>{authConfigError}</p><button type="button" className="text-button" onClick={loadAuthConfig}>Retry</button></div>;
  if (!authConfig) return <div className="verification-card" role="status"><span className="spinner" />Loading verification...</div>;
  if (authConfig.captchaProvider === 'LOCAL') return <LocalCaptcha key={resetKey} onTokenChange={onTokenChange} />;
  if (authConfig.captchaProvider === 'RECAPTCHA') return <RecaptchaWidget key={resetKey} onTokenChange={onTokenChange} siteKey={authConfig.recaptchaSiteKey || import.meta.env.VITE_RECAPTCHA_SITE_KEY} />;
  return null;
}

function LocalCaptcha({ onTokenChange }) {
  const callbackRef = useRef(onTokenChange);
  callbackRef.current = onTokenChange;
  const [challenge, setChallenge] = useState(null);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    let active = true;
    setChallenge(null); setAnswer(''); setError(''); setExpired(false);
    callbackRef.current('');
    loadChallenge().then((data) => { if (active) setChallenge(data); })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError, 'Verification could not be loaded.')); });
    return () => { active = false; };
  }, [version]);
  useEffect(() => {
    if (!challenge) return;
    const timer = setTimeout(() => { setExpired(true); callbackRef.current(''); }, Math.max(0, new Date(challenge.expiresAt) - Date.now()));
    return () => clearTimeout(timer);
  }, [challenge]);
  const updateAnswer = (event) => {
    const value = event.target.value.replace(/\D/g, '').slice(0, 3);
    setAnswer(value);
    callbackRef.current(value && challenge && !expired ? `${challenge.id}:${Number(value)}` : '');
  };
  return <div className={`verification-card ${expired || error ? 'verification-error' : ''}`}>
    <div className="verification-heading"><span className="verification-symbol"><Icon name="shield" size={19} /></span><div><strong>A quick human check</strong><small>Complete the sum to continue</small></div><button type="button" className="icon-button" aria-label="Get a new verification challenge" title="New challenge" onClick={() => setVersion((value) => value + 1)}><Icon name="refresh" size={16} /></button></div>
    {challenge && !expired ? <label className="verification-challenge"><span aria-hidden="true">{challenge.prompt}<i>=</i></span><span className="sr-only">What is {challenge.prompt}? Enter the answer</span><input aria-label={`Answer to ${challenge.prompt}`} inputMode="numeric" autoComplete="off" maxLength={3} value={answer} onChange={updateAnswer} placeholder="?" required /></label> : <p role="status">{error || (expired ? 'This challenge expired. Refresh to try again.' : 'Preparing your challenge...')}</p>}
    <small className="verification-caption"><Icon name="lock" size={11} />{answer && !expired ? 'Your answer will be checked when you submit.' : 'A fresh challenge is valid for five minutes.'}</small>
  </div>;
}

function RecaptchaWidget({ onTokenChange, siteKey }) {
  const containerRef = useRef(null);
  const widgetId = useRef(null);
  const callbackRef = useRef(onTokenChange);
  const [error, setError] = useState('');
  callbackRef.current = onTokenChange;

  useEffect(() => {
    if (!siteKey || !containerRef.current) { setError('Verification is not configured. Please contact the platform team.'); return undefined; }
    let active = true;
    loadRecaptcha().then((recaptcha) => {
      if (!active || !recaptcha) return;
      widgetId.current = recaptcha.render(containerRef.current, {
        sitekey: siteKey,
        callback: (token) => callbackRef.current(token),
        'expired-callback': () => callbackRef.current(''),
        'error-callback': () => {
          callbackRef.current('');
          setError('The CAPTCHA could not be verified. Please retry.');
        },
      });
    }).catch(() => { if (active) setError('The CAPTCHA service could not be loaded. Please refresh this page.'); });
    return () => {
      active = false;
      if (widgetId.current !== null && window.grecaptcha?.reset) window.grecaptcha.reset(widgetId.current);
    };
  }, [siteKey]);

  return <div className="captcha-wrap"><div ref={containerRef} />{error && <span className="field-error">{error}</span>}</div>;
}
