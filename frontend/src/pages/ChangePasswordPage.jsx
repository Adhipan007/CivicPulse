import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { BrandPanel } from '../components/BrandPanel';
import { useAuth } from '../context/AuthContext';
import { validateConfirmPassword, validatePassword } from '../utils/validation';

export function ChangePasswordPage() {
  const { changePassword, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const problem = validatePassword(form.next) || validateConfirmPassword(form.next, form.confirm);
    if (!form.current || problem) {
      setError(form.current ? problem : 'Enter your temporary password.');
      return;
    }
    setBusy(true);
    try {
      await changePassword(form.current, form.next);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const field = (name, label, autoComplete) => (
    <div className="field">
      <label className="field-label" htmlFor={`pw-${name}`}>{label}</label>
      <input id={`pw-${name}`} type="password" autoComplete={autoComplete} className="input-underline"
        value={form[name]} onChange={(e) => { setForm({ ...form, [name]: e.target.value }); setError(''); }} />
    </div>
  );

  return (
    <div className="auth-page">
      <div className="auth-card">
        <section className="auth-left" aria-label="Change password form">
          <Logo size={28} />
          <div className="auth-form-wrap">
            <div className="auth-heading-group">
              <h1 className="auth-heading">Set your own password</h1>
              <p className="auth-sub">Replace the temporary password before you continue.</p>
            </div>
            <form className="auth-form" onSubmit={submit} noValidate>
              {field('current', 'Temporary password', 'current-password')}
              {field('next', 'New password (8 or more characters)', 'new-password')}
              {field('confirm', 'Confirm new password', 'new-password')}
              {error && <span className="field-error" role="alert">{error}</span>}
              <button type="submit" className="btn-primary btn-full" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
              <button type="button" className="auth-link" onClick={() => { logout(); navigate('/login'); }}>Sign out</button>
            </form>
          </div>
          <span />
        </section>
        <BrandPanel />
      </div>
    </div>
  );
}
