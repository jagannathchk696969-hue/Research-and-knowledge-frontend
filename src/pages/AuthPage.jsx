import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { api, getApiErrorMessage } from '../api/client';

export function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') || 'login';
  const resetToken = searchParams.get('token') || '';

  const [mode, setMode] = useState(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { login, register, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode && ['login', 'register', 'forgot', 'reset'].includes(paramMode)) {
      setMode(paramMode);
    }
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const switchMode = (nextMode) => {
    setError('');
    setSuccessMsg('');
    setMode(nextMode);
    setSearchParams({ mode: nextMode });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email, password);
        navigate('/dashboard');
      } else if (mode === 'register') {
        await register(fullName, email, password);
        navigate('/dashboard');
      } else if (mode === 'forgot') {
        const { data } = await api.post('/auth/forgot-password', { email });
        setSuccessMsg(data.data.message);
      } else if (mode === 'reset') {
        const { data } = await api.post('/auth/reset-password', {
          token: resetToken,
          password,
        });
        setSuccessMsg(data.data.message);
      }
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const titleMap = {
    login: 'Sign in to ResearchX AI',
    register: 'Create your ResearchX AI account',
    forgot: 'Reset your password',
    reset: 'Choose a new password',
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-block">
          <Logo showTagline />
        </Link>
        <h1 className="mt-6 text-2xl font-bold tracking-tight text-slate-900">{titleMap[mode]}</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Autonomous multi-agent research &amp; verified reports
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-lg shadow-slate-200/70 rounded-2xl border border-slate-200 sm:px-9">
          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === 'register' && (
              <div className="rx-field flex flex-col">
                <label htmlFor="full-name" className="text-sm font-medium text-slate-800 mb-1.5">
                  Full name <span aria-hidden="true" className="text-red-600">*</span>
                </label>
                <input
                  id="full-name"
                  name="full-name"
                  type="text"
                  required
                  minLength={2}
                  autoComplete="name"
                  enterKeyHint="next"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Dr. Ada Lovelace"
                  className="w-full min-h-12 px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 bg-white focus:border-blue-600"
                />
                <div className="rx-error-msg">
                  <span role="img" aria-label="Error">⚠️</span> Enter your full name (at least 2 characters).
                </div>
              </div>
            )}

            {mode !== 'reset' && (
              <div className="rx-field flex flex-col">
                <label htmlFor="email" className="text-sm font-medium text-slate-800 mb-1.5">
                  Email address <span aria-hidden="true" className="text-red-600">*</span>
                </label>
                <span id="email-hint" className="text-xs text-slate-500 mb-1">
                  Format: you@example.com
                </span>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  spellCheck={false}
                  enterKeyHint={mode === 'forgot' ? 'done' : 'next'}
                  aria-describedby="email-hint"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  className="w-full min-h-12 px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 bg-white focus:border-blue-600"
                />
                <div className="rx-error-msg">
                  <span role="img" aria-label="Error">⚠️</span> Enter an email address in the format you@example.com.
                </div>
              </div>
            )}

            {mode !== 'forgot' && (
              <div className="rx-field flex flex-col">
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="password" className="text-sm font-medium text-slate-800">
                    Password <span aria-hidden="true" className="text-red-600">*</span>
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>

                {(mode === 'register' || mode === 'reset') && (
                  <p id="password-rules" className="text-xs text-slate-500 mb-1.5">
                    Minimum 8 characters with uppercase, lowercase, and a number.
                  </p>
                )}

                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={mode === 'login' ? 1 : 8}
                    pattern={mode === 'login' ? undefined : '(?=.*\\d)(?=.*[a-z])(?=.*[A-Z]).{8,}'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    enterKeyHint="done"
                    aria-describedby={mode === 'login' ? undefined : 'password-rules'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full min-h-12 pl-3.5 pr-12 py-2.5 rounded-xl border border-slate-300 text-slate-900 bg-white focus:border-blue-600"
                  />
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-500 hover:text-slate-800 rounded-lg"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {mode !== 'login' && (
                  <div className="rx-error-msg">
                    <span role="img" aria-label="Error">⚠️</span> Password must be at least 8 characters with uppercase, lowercase, and a digit.
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                ? 'Create Account'
                : mode === 'forgot'
                ? 'Send Reset Link'
                : 'Update Password'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200 text-center text-sm text-slate-600">
            {mode === 'login' ? (
              <>
                New to ResearchX AI?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-semibold text-blue-600 hover:text-blue-700"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-blue-600 hover:text-blue-700"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

