
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Shield, Briefcase, Wrench, User } from 'lucide-react';
import { Logo } from '../components/Logo';
import { BrandPanel } from '../components/BrandPanel';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { USE_MOCK_API } from '../api/client';
import { validateEmail } from '../utils/validation';

const DEMO_ROLES = [
  { role: 'Administrator', label: 'Admin', icon: Shield },
  { role: 'Department Manager', label: 'Manager', icon: Briefcase },
  { role: 'Field Officer', label: 'Field Officer', icon: Wrench },
  { role: 'Resident', label: 'Resident', icon: User },
];

export function LoginPage() {
  const {
    login,
    verifyLoginOtp,
    forgotPassword,
    resetPassword,
    loginAsDemo,
  } = useAuth();

  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState('login');
  const [email, setEmail] = useState(USE_MOCK_API ? 'admin@civicpulse.gov' : '');
  const [password, setPassword] = useState(USE_MOCK_API ? 'Password@123' : '');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [remember, setRemember] = useState(true);
  const [emailError, setEmailError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const eErr = validateEmail(email);
    setEmailError(eErr);
    setFormError('');

    if (eErr) return;

    if (!password) {
      setFormError('Please enter your password.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await login({ email, password, remember });

      if (!res.ok) {
        setFormError(res.error);
        return;
      }

      if (USE_MOCK_API) {
        showToast(`Welcome back, ${res.user.name}.`, 'success');
        navigate('/dashboard');
        return;
      }

      if (!res.challengeId) {
        setFormError('Unable to start OTP verification. Please try again.');
        return;
      }

      setChallengeId(res.challengeId);
      setStep('loginOtp');
      showToast('OTP verification started. Check your email.', 'success');
    } catch (err) {
      setFormError(err.message || 'Unable to sign in right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyLoginOtp = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!/^\d{6}$/.test(otp)) {
      setFormError('Enter a valid 6-digit OTP.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await verifyLoginOtp(challengeId, otp, remember);

      if (!res.ok) {
        setFormError(res.error);
        return;
      }

      showToast(`Welcome back, ${res.user.name}.`, 'success');
      navigate('/dashboard');
    } catch (err) {
      setFormError(err.message || 'Unable to verify OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();

    const eErr = validateEmail(email);
    setEmailError(eErr);
    setFormError('');

    if (eErr) return;

    setSubmitting(true);

    try {
      const res = await forgotPassword(email.trim());

      if (!res.ok) {
        setFormError(res.error);
        return;
      }

      if (!res.challengeId) {
        setFormError('Unable to process the request. Please try again.');
        return;
      }

      setChallengeId(res.challengeId);
      setOtp('');
      setStep('resetPassword');
      showToast(
        res.message || 'If an account exists, an OTP will be sent to your email.',
        'info'
      );
    } catch (err) {
      setFormError(err.message || 'Unable to process your request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!/^\d{6}$/.test(otp)) {
      setFormError('Enter a valid 6-digit OTP.');
      return;
    }

    if (newPassword.length < 8) {
      setFormError('Password must contain at least 8 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await resetPassword(challengeId, otp, newPassword);

      if (!res.ok) {
        setFormError(res.error);
        return;
      }

      showToast('Password reset successful. Please sign in.', 'success');
      setPassword('');
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setChallengeId('');
      setStep('login');
    } catch (err) {
      setFormError(err.message || 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = (roleName) => {
    const logged = loginAsDemo(roleName);

    if (logged) {
      showToast(`Signed in as ${logged.role} (${logged.name}).`, 'info');
      navigate('/dashboard');
    }
  };

  const backToLogin = () => {
    setStep('login');
    setOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setChallengeId('');
    setFormError('');
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <section className="auth-left" aria-label="Sign in form">
          <div className="auth-top">
            <Link to="/" aria-label="CivicPulse home">
              <Logo size={28} />
            </Link>
          </div>

          <div className="auth-form-wrap">
            <div className="auth-heading-group">
              <h1 className="auth-heading">
                {step === 'login' && 'Sign in to your account'}
                {step === 'loginOtp' && 'Verify your email'}
                {step === 'forgot' && 'Forgot password?'}
                {step === 'resetPassword' && 'Reset your password'}
              </h1>

              <p className="auth-sub">
                {step === 'login' && 'Access your organisation’s urban issue workspace.'}
                {step === 'loginOtp' && `Enter the 6-digit OTP sent to ${email}.`}
                {step === 'forgot' && 'Enter your registered email to request a password reset.'}
                {step === 'resetPassword' && 'Enter the OTP and choose your new password.'}
              </p>
            </div>

            {step === 'login' && (
              <form className="auth-form" onSubmit={handleSubmit} noValidate>
                <div className="field">
                  <label className="field-label" htmlFor="login-email">Email</label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    className={`input-underline ${emailError ? 'has-error' : ''}`}
                    placeholder="name@civicpulse.gov"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError(validateEmail(e.target.value));
                    }}
                  />
                  {emailError && (
                    <span className="field-error" role="alert">
                      <AlertCircle size={13} /> {emailError}
                    </span>
                  )}
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="login-password">Password</label>
                  <input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    className="input-underline"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFormError('');
                    }}
                  />
                </div>

                {formError && (
                  <span className="field-error" role="alert">
                    <AlertCircle size={13} /> {formError}
                  </span>
                )}

                <div className="auth-row-between">
                  <label className="checkbox-wrap">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                    />
                    <span>Remember me</span>
                  </label>

                  <button
                    type="button"
                    className="auth-link"
                    onClick={() => {
                      setStep('forgot');
                      setFormError('');
                      setEmailError('');
                    }}
                  >
                    Forgot password?
                  </button>
                </div>

                <button type="submit" className="btn-primary btn-full" disabled={submitting}>
                  {submitting ? 'Signing in…' : 'Sign in'}
                </button>
              </form>
            )}

            {step === 'loginOtp' && (
              <form className="auth-form" onSubmit={handleVerifyLoginOtp}>
                <div className="field">
                  <label className="field-label" htmlFor="login-otp">6-digit OTP</label>
                  <input
                    id="login-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    className="input-underline"
                    placeholder="Enter OTP"
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                      setFormError('');
                    }}
                  />
                </div>

                {formError && (
                  <span className="field-error" role="alert">
                    <AlertCircle size={13} /> {formError}
                  </span>
                )}

                <button type="submit" className="btn-primary btn-full" disabled={submitting}>
                  {submitting ? 'Verifying…' : 'Verify OTP'}
                </button>

                <button type="button" className="auth-link" onClick={backToLogin}>
                  Back to sign in
                </button>
              </form>
            )}

            {step === 'forgot' && (
              <form className="auth-form" onSubmit={handleForgotPassword} noValidate>
                <div className="field">
                  <label className="field-label" htmlFor="forgot-email">Registered email</label>
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    className={`input-underline ${emailError ? 'has-error' : ''}`}
                    placeholder="name@civicpulse.gov"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError(validateEmail(e.target.value));
                    }}
                  />
                  {emailError && (
                    <span className="field-error" role="alert">
                      <AlertCircle size={13} /> {emailError}
                    </span>
                  )}
                </div>

                {formError && (
                  <span className="field-error" role="alert">
                    <AlertCircle size={13} /> {formError}
                  </span>
                )}

                <button type="submit" className="btn-primary btn-full" disabled={submitting}>
                  {submitting ? 'Sending request…' : 'Continue'}
                </button>

                <button type="button" className="auth-link" onClick={backToLogin}>
                  Back to sign in
                </button>
              </form>
            )}

            {step === 'resetPassword' && (
              <form className="auth-form" onSubmit={handleResetPassword}>
                <div className="field">
                  <label className="field-label" htmlFor="reset-otp">6-digit OTP</label>
                  <input
                    id="reset-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    className="input-underline"
                    placeholder="Enter OTP"
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                      setFormError('');
                    }}
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="new-password">New password</label>
                  <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    className="input-underline"
                    placeholder="At least 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="confirm-password">Confirm password</label>
                  <input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    className="input-underline"
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>

                {formError && (
                  <span className="field-error" role="alert">
                    <AlertCircle size={13} /> {formError}
                  </span>
                )}

                <button type="submit" className="btn-primary btn-full" disabled={submitting}>
                  {submitting ? 'Resetting…' : 'Reset password'}
                </button>

                <button type="button" className="auth-link" onClick={backToLogin}>
                  Back to sign in
                </button>
              </form>
            )}

            {step === 'login' && (
              <>
                <p className="auth-switch">
                  Don’t have an account? <Link to="/register">Create one</Link>
                </p>

                {USE_MOCK_API && (
                  <div className="demo-strip">
                    <span className="demo-strip-label">Quick Demo Role Sign-In</span>
                    <div className="demo-chips">
                      {DEMO_ROLES.map(({ role, label, icon: Icon }) => (
                        <button
                          key={role}
                          type="button"
                          className="demo-chip"
                          onClick={() => handleDemo(role)}
                        >
                          <Icon size={13} color="#1E929E" />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <p className="auth-footer-note">
            Role-based access · Organisation-isolated data · Immutable audit trail
          </p>
        </section>

        <BrandPanel />
      </div>
    </div>
  );
}
