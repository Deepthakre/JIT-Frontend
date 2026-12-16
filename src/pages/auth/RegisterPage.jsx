import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { UtensilsCrossed, User, Mail, Phone, IdCard, Lock, ShieldCheck } from 'lucide-react';
import Button from '../../components/common/Button';
import { Card, CardBody } from '../../components/common/Card';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import api, { getErrorMessage } from '../../services/api';
import { INSTITUTION_NAME } from '../../utils/constants';

export default function RegisterPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { register, verifyOtp } = useAuth();

  const [step, setStep] = useState(location.state?.pendingVerifyEmail ? 'otp' : 'form');
  const [devOtp, setDevOtp] = useState(location.state?.devOtpPreview || '');
  const [form, setForm] = useState({
    name: '',
    email: location.state?.pendingVerifyEmail || '',
    phone: '',
    collegeId: '',
    password: '',
    userType: 'student',
  });
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.phone || !form.collegeId || form.password.length < 8) {
      setError('All fields are required and password must be at least 8 characters.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await register(form);
      if (res.data?.devOtpPreview) setDevOtp(res.data.devOtpPreview);
      setStep('otp');
      showToast({
        title: 'OTP Sent',
        message: 'Check your email for the 6-digit verification code.',
        variant: 'success',
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    if (otpCode.trim().length !== 6) {
      setError('Enter the 6-digit verification code.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await verifyOtp({ email: form.email, code: otpCode.trim() });
      showToast({
        title: 'Account Verified',
        message: 'Welcome to JIT Smart Canteen!',
        variant: 'success',
      });
      navigate('/student', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid or expired OTP.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      const res = await api.post('/auth/resend-otp', { email: form.email });
      if (res.data?.data?.devOtpPreview) setDevOtp(res.data.data.devOtpPreview);
      showToast({ title: 'OTP Resent', message: 'A fresh OTP has been sent.', variant: 'info' });
    } catch (err) {
      showToast({ title: 'Error', message: getErrorMessage(err), variant: 'error' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <UtensilsCrossed className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-base font-bold text-slate-900">JIT Smart Canteen</p>
            <p className="text-xs text-slate-500">{INSTITUTION_NAME}</p>
          </div>
        </Link>

        <Card>
          <CardBody className="p-6 sm:p-8">
            {step === 'form' ? (
              <>
                <h1 className="font-display text-xl font-bold text-slate-900">
                  Student &amp; Faculty Sign Up
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Register with your college email and roll number / employee ID.
                </p>

                {error && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    {error}
                  </div>
                )}

                <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Account Type</label>
                    <select
                      value={form.userType}
                      onChange={handleChange('userType')}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    >
                      <option value="student">Student</option>
                      <option value="faculty">Faculty</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Full Name</label>
                    <div className="relative mt-1">
                      <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        value={form.name}
                        onChange={handleChange('name')}
                        placeholder="Aarav Sharma"
                        className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">College Email</label>
                    <div className="relative mt-1">
                      <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        value={form.email}
                        onChange={handleChange('email')}
                        placeholder="aarav.sharma@jit.edu.in"
                        className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Phone</label>
                      <div className="relative mt-1">
                        <Phone className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <input
                          type="tel"
                          value={form.phone}
                          onChange={handleChange('phone')}
                          placeholder="9876543210"
                          className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Roll No / ID</label>
                      <div className="relative mt-1">
                        <IdCard className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          value={form.collegeId}
                          onChange={handleChange('collegeId')}
                          placeholder="JIT24CS015"
                          className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Password (min 8 chars)
                    </label>
                    <div className="relative mt-1">
                      <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="password"
                        value={form.password}
                        onChange={handleChange('password')}
                        placeholder="Create a strong password"
                        className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                      />
                    </div>
                  </div>

                  <Button type="submit" className="w-full" size="lg" loading={loading}>
                    Register &amp; Send OTP
                  </Button>
                </form>
              </>
            ) : (
              <>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 mb-3">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h1 className="font-display text-xl font-bold text-slate-900">Verify Your Email</h1>
                <p className="mt-1 text-sm text-slate-500">
                  Enter the 6-digit OTP sent to <strong>{form.email}</strong>.
                </p>

                {devOtp && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                    Dev Mode OTP Preview (SMTP not configured):{' '}
                    <strong className="font-mono">{devOtp}</strong>
                  </div>
                )}

                {error && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    {error}
                  </div>
                )}

                <form onSubmit={handleOtpSubmit} className="mt-5 space-y-4">
                  <input
                    type="text"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full rounded-xl border border-slate-300 py-3 text-center font-mono text-2xl font-bold tracking-[0.4em] focus:border-brand-500 focus:outline-none"
                  />
                  <Button type="submit" className="w-full" size="lg" loading={loading}>
                    Verify &amp; Continue
                  </Button>
                </form>

                <div className="mt-4 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={handleResend}
                    className="font-semibold text-brand-600 hover:text-brand-700"
                  >
                    Resend OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep('form')}
                    className="text-slate-500 hover:text-slate-800"
                  >
                    Change email
                  </button>
                </div>
              </>
            )}

            <p className="mt-5 text-center text-xs text-slate-600">
              Already registered?{' '}
              <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
                Sign in
              </Link>
            </p>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
