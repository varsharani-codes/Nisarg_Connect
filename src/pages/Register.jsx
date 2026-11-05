import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, AtSign, Eye, EyeOff, UserPlus, CheckCircle2, ArrowRight, AlertTriangle, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Logo } from '../components/ui/Logo';
import { AuthBanner } from '../components/auth/AuthBanner';
import { getAuthErrorMessage, isRateLimitError } from '../utils/authErrors';

export const Register = () => {
  const { register, resendConfirmationEmail, isConfigured, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [resendStatus, setResendStatus] = useState({ sent: false, loading: false });

  // Guard against concurrent or rapid multiple submissions
  const submittingRef = useRef(false);
  const resendingRef = useRef(false);

  // If user is already authenticated, redirect to profile
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/profile', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleNameChange = (e) => {
    const val = e.target.value;
    setFullName(val);
    if (!username || username === fullName.toLowerCase().replace(/[^a-z0-9_]/g, '_')) {
      setUsername(val.toLowerCase().replace(/[^a-z0-9_]/g, '_'));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Prevent duplicate calls if already submitting
    if (submittingRef.current || loading) {
      return;
    }

    setErrorMsg('');
    setIsRateLimited(false);

    if (!fullName.trim() || !username.trim() || !email.trim() || !password) {
      setErrorMsg('Please fill in all required fields.');
      return;
    }

    if (username.trim().length < 3) {
      setErrorMsg('Username must be at least 3 characters.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      const { data, error } = await register({
        email,
        password,
        fullName,
        username,
      });

      if (error) {
        const rateLimited = isRateLimitError(error);
        setIsRateLimited(rateLimited);
        setErrorMsg(getAuthErrorMessage(error, 'Failed to create account.'));
      } else if (data?.user) {
        // If email confirmation is enabled, session will be null
        if (!data.session) {
          setIsSuccess(true);
        } else {
          // If email confirmation is disabled in Supabase, user is immediately signed in
          navigate('/profile', { replace: true });
        }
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

  const handleResend = async () => {
    if (resendingRef.current || resendStatus.loading || resendStatus.sent) {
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
        setErrorMsg(getAuthErrorMessage(error, 'Failed to resend confirmation email.'));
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

  if (isSuccess) {
    return (
      <div className="min-h-[80vh] flex flex-col justify-center items-center px-4 py-8 animate-in fade-in duration-300">
        <div className="w-full max-w-md">
          <Card className="p-8 text-center rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs">
            <div className="w-16 h-16 bg-eco-100 dark:bg-eco-900/50 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-eco-600 dark:text-eco-400" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
              Verify your email
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
              We've sent a verification link to <strong className="text-slate-900 dark:text-slate-200">{email}</strong>. Please check your inbox and verify your email to complete registration.
            </p>

            {resendStatus.sent && (
              <div className="mb-4 p-2.5 rounded-lg bg-eco-50 dark:bg-eco-950/40 border border-eco-200 text-eco-800 dark:text-eco-200 text-xs">
                Verification link resent! Check your inbox or spam folder.
              </div>
            )}

            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-200 text-xs text-left">
                {errorMsg}
              </div>
            )}

            <div className="space-y-3">
              <Button
                variant="outline"
                onClick={handleResend}
                disabled={resendStatus.loading || resendStatus.sent}
                className="w-full py-2.5 text-sm"
              >
                {resendStatus.loading ? 'Resending...' : resendStatus.sent ? 'Link Sent!' : 'Resend Verification Email'}
              </Button>
              <Link to="/login" className="block w-full">
                <Button className="w-full py-2.5 text-sm">
                  Go to Login
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] flex flex-col justify-center items-center px-4 py-8 animate-in fade-in duration-300">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-6 text-center">
          <Logo className="mb-3 scale-110" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Create an Account
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Join the NisargConnect community for sustainable living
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
                    {isRateLimited ? 'Supabase Email Rate Limit Reached' : 'Registration Error'}
                  </p>
                  <p className="text-xs leading-relaxed opacity-95">{errorMsg}</p>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Full Name / Display Name
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={fullName}
                  onChange={handleNameChange}
                  placeholder="e.g. Maya Sharma"
                  required
                  disabled={loading}
                  className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500 focus:border-transparent text-sm transition-all disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Username
              </label>
              <div className="relative">
                <AtSign className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'))}
                  placeholder="e.g. maya_green"
                  required
                  disabled={loading}
                  className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500 focus:border-transparent text-sm transition-all disabled:opacity-60"
                />
              </div>
              <span className="text-[11px] text-slate-400 mt-1 block">Lowercase letters, numbers, and underscores</span>
            </div>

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
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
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

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  required
                  disabled={loading}
                  className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500 focus:border-transparent text-sm transition-all disabled:opacity-60"
                />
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
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Register</span>
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-eco-600 dark:text-eco-400 hover:underline inline-flex items-center gap-1"
              >
                Sign in
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};
