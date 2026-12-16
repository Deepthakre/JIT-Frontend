import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UtensilsCrossed, Mail, Lock, ArrowLeft } from 'lucide-react';
import Button from '../../components/common/Button';
import { Card, CardBody } from '../../components/common/Card';
import { useToast } from '../../context/ToastContext';
import api, { getErrorMessage } from '../../services/api';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      if (res.data?.data?.devOtpPreview) setDevOtp(res.data.data.devOtpPreview);
      setStep('reset');
      showToast({
        title: 'Reset OTP Sent',
        message: 'Check your email for the 6-digit reset OTP.',
        variant: 'info',
      });
    } catch (err) {
      showToast({ title: 'Error', message: getErrorMessage(err), variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (code.length !== 6 || newPassword.length < 8) {
      showToast({
        title: 'Invalid Input',
        message: 'Enter the 6-digit OTP and a password of at least 8 characters.',
        variant: 'warning',
      });
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { email, code, newPassword });
      showToast({
        title: 'Password Updated',
        message: 'You can now sign in with your new password.',
        variant: 'success',
      });
      navigate('/login');
    } catch (err) {
      showToast({ title: 'Reset Failed', message: getErrorMessage(err), variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <UtensilsCrossed className="h-5 w-5" />
          </div>
          <span className="font-display text-base font-bold text-slate-900">JIT Smart Canteen</span>
        </Link>

        <Card>
          <CardBody className="p-6 sm:p-8">
            <h1 className="font-display text-xl font-bold text-slate-900">Reset your password</h1>

            {step === 'email' ? (
              <form onSubmit={handleRequestOtp} className="mt-4 space-y-4">
                <p className="text-sm text-slate-500">
                  Enter your college email to receive a 6-digit password reset OTP.
                </p>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">College Email</label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student1@jit.edu.in"
                      required
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" size="lg" loading={loading}>
                  Send Reset OTP
                </Button>
              </form>
            ) : (
              <form onSubmit={handleReset} className="mt-4 space-y-4">
                {devOtp && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    Dev Mode OTP Preview: <strong className="font-mono">{devOtp}</strong>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-700">6-Digit OTP</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    New Password (min 8 chars)
                  </label>
                  <div className="relative mt-1">
                    <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" size="lg" loading={loading}>
                  Update Password
                </Button>
              </form>
            )}

            <Link
              to="/login"
              className="mt-5 flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Sign In
            </Link>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
