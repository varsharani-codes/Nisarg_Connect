import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, LogIn, ArrowRight, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Logo } from '../components/ui/Logo';
import { AuthBanner } from '../components/auth/AuthBanner';
import { getAuthErrorMessage, isRateLimitError } from '../utils/authErrors';

export const Login = () => {
  const { login, resendConfirmationEmail, isConfigured, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [isUnconfirmed, setIsUnconfirmed] = useState(false);
  const [resendStatus, setResendStatus] = useState({ sent: false, loading: false });

  const submittingRef = useRef(false);
  const resendingRef = useRef(false);

  const from = location.state?.from?.pathname || '/profile';

  // If already authenticated, redirect to destination
  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submittingRef.current || loading) {
      return;
    }

    setErrorMsg('');
    setIsRateLimited(false);
    setIsUnconfirmed(false);
    setResendStatus({ sent: false, loading: false });

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      const { data, error } = await login(email, password);

      if (error) {
        const rateLimited = isRateLimitError(error);
        setIsRateLimited(rateLimited);
        const formatted = getAuthErrorMessage(error, 'Failed to sign in.');
        setErrorMsg(formatted);

        const rawMsg = String(error.message || '').toLowerCase();
        if (rawMsg.includes('confirm') || error.code === 'email_not_confirmed') {
          setIsUnconfirmed(true);
        }
      } else if (data?.user) {
        navigate(from, { replace: true });
      }
    } catch (err) {
      const rateLimited = isRateLimitError(err);
      setIsRateLimited(rateLimited);
      setErrorMsg(getAuthErrorMessage(err, 'An unexpected error occurred.'));
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!email.trim() || resendingRef.current || resendStatus.loading || resendStatus.sent) {
      return;
    }

    resendingRef.current = true;
    setResendStatus({ sent: false, loading: true });
    setErrorMsg('');
    setIsRateLimited(false);

    try {
      const { error } = await resendConfirmationEmail(email);
      if (error) {
        const rateLimited = isRateLimitError(error);
        setIsRateLimited(rateLimited);
        setErrorMsg(getAuthErrorMessage(error, 'Could not resend email.'));
        setResendStatus({ sent: false, loading: false });
      } else {
        setResendStatus({ sent: true, loading: false });
      }
    } catch (err) {
      const rateLimited = isRateLimitError(err);
      setIsRateLimited(rateLimited);
      setErrorMsg(getAuthErrorMessage(err, 'Failed to resend confirmation email.'));
      setResendStatus({ sent: false, loading: false });
    } finally {
      resendingRef.current = false;
    }
  };

  return (
    <div className="min-h-[80vh] flex flex-col justify-center items-center px-4 py-8 animate-in fade-in duration-300">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-6 text-center">
          <Logo className="mb-3 scale-110" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Welcome Back
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Sign in to continue connecting and acting for nature
          </p>
        </div>

        {!isConfigured && <AuthBanner />}

        <Card className="p-6 sm:p-8 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs">
          {errorMsg && (
            <div
              className={`mb-5 p-4 rounded-xl border text-sm ${
                isRateLimited
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                  : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {isRateLimited ? (
                  <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 space-y-1">
                  <p className="font-semibold">
                    {isRateLimited ? 'Email Rate Limit Reached' : 'Sign In Error'}
                  </p>
                  <p className="text-xs leading-relaxed opacity-95">{errorMsg}</p>
                </div>
              </div>

              {isUnconfirmed && !isRateLimited && (
                <div className="mt-3 pt-2 border-t border-red-200 dark:border-red-900 flex items-center justify-between">
                  <span className="text-xs">Didn't receive verification link?</span>
                  <button
                    type="button"
                    onClick={handleResendConfirmation}
                    disabled={resendStatus.loading || resendStatus.sent}
                    className="text-xs font-semibold underline hover:text-red-900 dark:hover:text-red-100 disabled:opacity-50"
                  >
                    {resendStatus.loading ? 'Sending...' : resendStatus.sent ? 'Sent!' : 'Resend link'}
                  </button>
                </div>
              )}
            </div>
          )}

          {resendStatus.sent && (
            <div className="mb-5 p-3 rounded-xl bg-eco-50 dark:bg-eco-950/40 border border-eco-200 dark:border-eco-900 text-eco-800 dark:text-eco-200 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-eco-600 shrink-0" />
              <span>Confirmation email sent! Please check your inbox.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  autoComplete="email"
                  required
                  disabled={loading}
                  className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500 focus:border-transparent text-sm transition-all disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-eco-600 dark:text-eco-400 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  disabled={loading}
                  className="w-full pl-10 pr-10 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500 focus:border-transparent text-sm transition-all disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading || !isConfigured}
              className="w-full py-2.5 mt-2 gap-2 shadow-eco-600/20"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Sign In</span>
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Don't have an account?{' '}
              <Link
                to="/register"
                className="font-semibold text-eco-600 dark:text-eco-400 hover:underline inline-flex items-center gap-1"
              >
                Sign up
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};
