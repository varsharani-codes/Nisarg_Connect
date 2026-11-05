import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2, Send, AlertTriangle, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Logo } from '../components/ui/Logo';
import { AuthBanner } from '../components/auth/AuthBanner';
import { getAuthErrorMessage, isRateLimitError } from '../utils/authErrors';

export const ForgotPassword = () => {
  const { resetPasswordForEmail, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const submittingRef = useRef(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submittingRef.current || loading) {
      return;
    }

    setErrorMsg('');
    setIsRateLimited(false);

    if (!email.trim()) {
      setErrorMsg('Please enter your email address.');
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      const { error } = await resetPasswordForEmail(email);
      if (error) {
        const rateLimited = isRateLimitError(error);
        setIsRateLimited(rateLimited);
        setErrorMsg(getAuthErrorMessage(error, 'Failed to send reset link.'));
      } else {
        setIsSubmitted(true);
      }
    } catch (err) {
      const rateLimited = isRateLimitError(err);
      setIsRateLimited(rateLimited);
      setErrorMsg(getAuthErrorMessage(err, 'An error occurred.'));
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex flex-col justify-center items-center px-4 py-8 animate-in fade-in duration-300">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-6 text-center">
          <Logo className="mb-3 scale-110" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Reset Password
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Enter your email to receive a password reset link
          </p>
        </div>

        {!isConfigured && <AuthBanner />}

        <Card className="p-6 sm:p-8 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs">
          {isSubmitted ? (
            <div className="text-center py-4">
              <div className="w-14 h-14 bg-eco-100 dark:bg-eco-900/50 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-7 h-7 text-eco-600 dark:text-eco-400" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Check your inbox
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
                If an account exists for <strong className="text-slate-900 dark:text-slate-200">{email}</strong>, you will receive an email with instructions to reset your password.
              </p>
              <Link to="/login">
                <Button variant="outline" className="w-full">
                  Return to Login
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div
                  className={`p-3.5 rounded-xl border text-sm ${
                    isRateLimited
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                      : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {isRateLimited ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    ) : (
                      <Info className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    )}
                    <span className="text-xs leading-relaxed">{errorMsg}</span>
                  </div>
                </div>
              )}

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
                    required
                    disabled={loading}
                    className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500 focus:border-transparent text-sm transition-all disabled:opacity-60"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading || !isConfigured}
                className="w-full py-2.5 mt-2 gap-2"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Sending Reset Link...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Send Reset Link</span>
                  </>
                )}
              </Button>

              <div className="pt-4 text-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-eco-600 dark:hover:text-eco-400"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to Login
                </Link>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};
