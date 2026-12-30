import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { Logo } from '../components/Logo';
import { BrandPanel } from '../components/BrandPanel';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validateConfirmPassword, validateEmail, validatePassword } from '../utils/validation';

export function RegisterPage() {
  const { register, organisations } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [orgId, setOrgId] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [touched, setTouched] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const emailErr = touched.email || email ? validateEmail(email) : '';
  const passErr = touched.password || password ? validatePassword(password) : '';
  const confirmErr =
    touched.confirmPassword || confirmPassword
      ? validateConfirmPassword(password, confirmPassword)
      : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ fullName: true, email: true, password: true, confirmPassword: true });
    setFormError('');

    const eErr = validateEmail(email);
    const pErr = validatePassword(password);
    const cErr = validateConfirmPassword(password, confirmPassword);
    if (!fullName.trim()) {
      setFormError('Full name is required.');
      return;
    }
    if (eErr || pErr || cErr) return;
    if (!accepted) {
      setFormError('Please agree to the municipal terms and privacy notice.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await register({ fullName, email, password, orgId: orgId || organisations[0]?.id });
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      showToast('Account created! Welcome to CivicPulse.', 'success');
      navigate('/dashboard');
    } catch (err) {
      setFormError(err.message || 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <section className="auth-left" aria-label="Create account form">
          <div className="auth-top">
            <Link to="/" aria-label="CivicPulse home"><Logo size={28} /></Link>
          </div>

          <div className="auth-form-wrap" style={{ gap: 18 }}>
            <div className="auth-heading-group">
              <h1 className="auth-heading">Create account</h1>
              <p className="auth-sub">Report civic issues and track resolution in your ward.</p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit} noValidate style={{ gap: 13 }}>
              <div className="field">
                <label className="field-label" htmlFor="reg-name">Full name</label>
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  className="input-underline"
                  placeholder="Rohan Desai"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setFormError('');
                  }}
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="reg-email">Email</label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  className={`input-underline ${emailErr ? 'has-error' : ''}`}
                  placeholder="you@example.com"
                  value={email}
                  onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                  onChange={(e) => setEmail(e.target.value)}
                />
                {emailErr && (
                  <span className="field-error" role="alert">
                    <AlertCircle size={13} /> {emailErr}
                  </span>
                )}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="reg-org">Municipality / Organisation</label>
                <select
                  id="reg-org"
                  className="input-underline select-underline"
                  value={orgId}
                  onChange={(e) => setOrgId(e.target.value)}
                >
                  {organisations.map((org) => (
                    <option key={org.id} value={org.id}>{org.name}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="reg-password">Password</label>
                <input
                  id="reg-password"
                  type="password"
                  autoComplete="new-password"
                  className={`input-underline ${passErr ? 'has-error' : ''}`}
                  placeholder="Minimum 8 characters"
                  value={password}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {passErr && (
                  <span className="field-error" role="alert">
                    <AlertCircle size={13} /> {passErr}
                  </span>
                )}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="reg-confirm">Confirm password</label>
                <input
                  id="reg-confirm"
                  type="password"
                  autoComplete="new-password"
                  className={`input-underline ${confirmErr ? 'has-error' : ''}`}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onBlur={() => setTouched((t) => ({ ...t, confirmPassword: true }))}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                {confirmErr && (
                  <span className="field-error" role="alert">
                    <AlertCircle size={13} /> {confirmErr}
                  </span>
                )}
              </div>

              <label className="checkbox-wrap" style={{ marginTop: 2 }}>
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => {
                    setAccepted(e.target.checked);
                    setFormError('');
                  }}
                />
                <span>I agree to the terms of civic service and privacy policy</span>
              </label>

              {formError && (
                <span className="field-error" role="alert">
                  <AlertCircle size={13} /> {formError}
                </span>
              )}

              <button type="submit" className="btn-primary btn-full" disabled={submitting} style={{ marginTop: 4 }}>
                {submitting ? 'Creating account…' : 'Sign up'}
              </button>
            </form>

            <p className="auth-switch">
              Already have an account? <Link to="/login">Log in here</Link>
            </p>
          </div>

          <p className="auth-footer-note">
            New accounts default to Resident access with org-scoped tracking.
          </p>
        </section>

        <BrandPanel />
      </div>
    </div>
  );
}
