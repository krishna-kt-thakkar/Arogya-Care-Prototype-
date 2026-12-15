import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Heart, Droplets, Moon, Footprints, Pill, Brain, Scale,
  Shield, Sparkles, ArrowRight,
  Trophy, Activity, Bot, MapPin, FileText, CheckCircle,
  Users, TrendingUp, Clock,
  Mail, Lock, User, Eye, EyeOff, AlertCircle, Chrome,
  KeyRound, Send, ArrowLeft, Play, Check
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../hooks/useLanguage';

type AuthMode = 'login' | 'signup' | 'signup-verify' | 'otp-send' | 'otp-verify' | 'forgot' | 'email-sent';

const VALID_MODES: AuthMode[] = ['login', 'signup', 'signup-verify', 'otp-send', 'otp-verify', 'forgot', 'email-sent'];

// Scroll-animated section wrapper
const AnimatedSection: React.FC<{ children: React.ReactNode; className?: string; delay?: number }> = ({ children, className = '', delay = 0 }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: 24 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
};

// Feature card
const FeatureCard: React.FC<{
  icon: LucideIcon;
  title: string;
  description: string;
  accentClass: string;
  delay: number;
}> = ({ icon: Icon, title, description, accentClass, delay }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-40px' });
  return (
    <motion.div
      ref={ref}
      className="group bg-card-surface border border-card-custom rounded-2xl p-6 hover:border-brand-from/40 transition-all duration-300"
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.45, delay }}
      whileHover={{ y: -4 }}
    >
      <div className={`inline-flex p-3 rounded-xl mb-4 ${accentClass}`}>
        <Icon className="h-5 w-5 text-white" />
      </div>
      <h3 className="text-base font-bold text-primary-custom mb-1.5">{title}</h3>
      <p className="text-sm text-secondary-custom leading-relaxed">{description}</p>
    </motion.div>
  );
};

// Stat counter card
const StatCard: React.FC<{ value: string; label: string; delay: number }> = ({ value, label, delay }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });
  return (
    <motion.div
      ref={ref}
      className="text-center"
      initial={{ opacity: 0, y: 12 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.4, delay }}
    >
      <p className="text-3xl sm:text-4xl font-extrabold text-primary-custom mb-1 tracking-tight">{value}</p>
      <p className="text-xs sm:text-sm text-secondary-custom font-medium">{label}</p>
    </motion.div>
  );
};

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isLoading, isPrototypeMode, login, signup, signInWithGoogle, sendOtp, verifyOtp, resetPassword, continueAsGuest } = useAuth();

  const urlMode = searchParams.get('mode') as AuthMode | null;
  const initialMode: AuthMode = (urlMode && VALID_MODES.includes(urlMode)) ? urlMode : 'login';

  // Auth portal state
  const [authMode, setAuthMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [signupOtpCode, setSignupOtpCode] = useState(['', '', '', '', '', '']);
  const signupOtpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Centralized navigation whenever user becomes truthy
  useEffect(() => {
    if (user && !isLoading) {
      const hasSeenWelcome = localStorage.getItem('arogya_hasSeenWelcome');
      if (hasSeenWelcome) {
        navigate('/dashboard', { replace: true });
      } else {
        navigate('/welcome', { replace: true });
      }
    }
  }, [user, isLoading, navigate]);

  // Sync authMode from URL search params
  useEffect(() => {
    const modeFromUrl = searchParams.get('mode') as AuthMode | null;
    if (modeFromUrl && VALID_MODES.includes(modeFromUrl) && modeFromUrl !== authMode) {
      setAuthMode(modeFromUrl);
      setAuthError('');
      setAuthSuccess('');
    }
  }, [searchParams, authMode]);

  // Auto-scroll to auth portal if visiting /login directly
  useEffect(() => {
    if (window.location.pathname === '/login') {
      setTimeout(() => {
        document.getElementById('auth-portal')?.scrollIntoView({ behavior: 'smooth' });
      }, 300);
    }
  }, []);

  const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  const isValidPassword = (p: string) => p.length >= 6;

  const getPasswordStrength = (p: string): { label: string; color: string; width: string } => {
    if (p.length === 0) return { label: '', color: '', width: '0%' };
    if (p.length < 6) return { label: 'Weak', color: 'bg-red-500', width: '25%' };
    if (p.length < 8) return { label: 'Fair', color: 'bg-amber-500', width: '50%' };
    if (p.length < 12 && /[A-Z]/.test(p) && /[0-9]/.test(p)) return { label: 'Strong', color: 'bg-emerald-500', width: '75%' };
    if (p.length >= 12 && /[A-Z]/.test(p) && /[0-9]/.test(p) && /[^A-Za-z0-9]/.test(p)) return { label: 'Excellent', color: 'bg-violet-500', width: '100%' };
    return { label: 'Fair', color: 'bg-amber-500', width: '50%' };
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) value = value.slice(-1);
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otpCode];
    newOtp[index] = value;
    setOtpCode(newOtp);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otpCode[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const switchAuthTo = (m: AuthMode) => {
    setAuthMode(m);
    setAuthError('');
    setAuthSuccess('');
    setSearchParams({ mode: m }, { replace: false });
  };

  const scrollToAuth = () => {
    document.getElementById('auth-portal')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Direct prototype start (1-click)
  const handlePrototypeStart = () => {
    continueAsGuest();
  };

  // Auth Handlers
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!isValidEmail(email)) { setAuthError('Please enter a valid email address'); return; }
    if (!isValidPassword(password)) { setAuthError('Password must be at least 6 characters'); return; }

    setIsSubmitting(true);
    const result = await login(email, password);
    if (!result.success) {
      setAuthError(result.error || 'Login failed');
    }
    setIsSubmitting(false);
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!name.trim()) { setAuthError('Please enter your name'); return; }
    if (!isValidEmail(email)) { setAuthError('Please enter a valid email address'); return; }
    if (!isValidPassword(password)) { setAuthError('Password must be at least 6 characters'); return; }

    setIsSubmitting(true);
    const result = await signup(name, email, password, gender);
    if (result.success) {
      // In prototype mode, user is already signed in and centralized useEffect navigates to /welcome
      if (!isPrototypeMode) {
        const otpResult = await sendOtp(email);
        if (otpResult.success) {
          setSignupOtpCode(['', '', '', '', '', '']);
          switchAuthTo('signup-verify');
          setAuthSuccess(`Verification code sent to ${email}`);
          startResendCooldown();
          setTimeout(() => signupOtpRefs.current[0]?.focus(), 100);
        } else {
          setSignupOtpCode(['', '', '', '', '', '']);
          switchAuthTo('signup-verify');
          setAuthError('Could not send verification code. Tap Resend below.');
        }
      }
    } else {
      if (result.error && result.error.includes('already exists')) {
        setAuthError(result.error);
        switchAuthTo('login');
      } else {
        setAuthError(result.error || 'Sign up failed');
      }
    }
    setIsSubmitting(false);
  };

  const startResendCooldown = () => {
    setResendCooldown(45);
    const interval = setInterval(() => {
      setResendCooldown(prev => {
        if (prev <= 1) { clearInterval(interval); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const handleResendSignupOtp = async () => {
    if (resendCooldown > 0) return;
    setAuthError('');
    setIsSubmitting(true);
    const result = await sendOtp(email);
    if (result.success) {
      setAuthSuccess(`New code sent to ${email}`);
      startResendCooldown();
    } else {
      setAuthError(result.error || 'Failed to resend code');
    }
    setIsSubmitting(false);
  };

  const handleSignupOtpChange = (index: number, value: string) => {
    if (value.length > 1) value = value.slice(-1);
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...signupOtpCode];
    newOtp[index] = value;
    setSignupOtpCode(newOtp);
    if (value && index < 5) signupOtpRefs.current[index + 1]?.focus();
  };

  const handleSignupOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !signupOtpCode[index] && index > 0) {
      signupOtpRefs.current[index - 1]?.focus();
    }
  };

  const handleSignupVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const code = signupOtpCode.join('');
    if (code.length !== 6) { setAuthError('Please enter the 6-digit verification code'); return; }

    setIsSubmitting(true);
    const result = await verifyOtp(email, code);
    if (!result.success) {
      setAuthError(result.error || 'Invalid or expired code. Try again or resend.');
    }
    setIsSubmitting(false);
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!isValidEmail(email)) { setAuthError('Please enter a valid email'); return; }

    setIsSubmitting(true);
    const result = await sendOtp(email);
    if (result.success) {
      switchAuthTo('otp-verify');
      setAuthSuccess(isPrototypeMode ? `Prototype mode: enter any 6 digits (e.g. 123456)` : `OTP sent to ${email}`);
    } else {
      setAuthError(result.error || 'Failed to send OTP');
    }
    setIsSubmitting(false);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const code = otpCode.join('');
    if (code.length !== 6) { setAuthError('Please enter the 6-digit code'); return; }

    setIsSubmitting(true);
    const result = await verifyOtp(email, code);
    if (!result.success) {
      setAuthError(result.error || 'Invalid OTP');
    }
    setIsSubmitting(false);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!isValidEmail(email)) { setAuthError('Please enter your email'); return; }

    setIsSubmitting(true);
    const result = await resetPassword(email);
    if (result.success) {
      switchAuthTo('email-sent');
      setAuthSuccess(
        isPrototypeMode
          ? `Prototype mode: password reset simulated for ${email}. You can sign in directly with any password (6+ chars).`
          : `Password reset link sent to ${email}. Please check your inbox.`
      );
    } else {
      setAuthError(result.error || 'Failed to send reset link');
    }
    setIsSubmitting(false);
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setIsSubmitting(true);
    try {
      const success = await signInWithGoogle();
      if (!success) {
        setAuthError('Google Sign-In was cancelled or failed.');
      }
    } catch (err: unknown) {
      console.error('Google Sign-In error:', err);
      setAuthError((err as Error)?.message || 'Google Sign-In failed.');
    }
    setIsSubmitting(false);
  };

  const passwordStrength = getPasswordStrength(password);

  const features = [
    { icon: Droplets, title: 'Water Tracker', description: 'Log daily hydration with clear progress targets and gentle reminders.', accentClass: 'bg-cyan-600' },
    { icon: Moon, title: 'Sleep Analytics', description: 'Track sleep duration, consistency, and nightly rest quality.', accentClass: 'bg-indigo-600' },
    { icon: Footprints, title: 'Step Counter', description: 'Monitor daily movement goals and weekly activity trends.', accentClass: 'bg-orange-600' },
    { icon: Pill, title: 'Medication Reminders', description: 'Keep schedules organized and track daily dose adherence.', accentClass: 'bg-emerald-600' },
    { icon: Brain, title: 'Mental Wellness', description: 'Mood check-ins, gratitude journaling, and guided breathing.', accentClass: 'bg-rose-600' },
    { icon: Scale, title: 'BMI & Vitals', description: 'Record weight, BMI, blood pressure, and heart rate in one place.', accentClass: 'bg-amber-600' },
    { icon: Bot, title: 'Health Assistant', description: 'Ask everyday wellness questions and get structured guidance.', accentClass: 'bg-violet-600' },
    { icon: Trophy, title: 'Streaks & Milestones', description: 'Stay consistent with daily streaks and achievement badges.', accentClass: 'bg-yellow-600' },
    { icon: FileText, title: 'Report Decoder', description: 'Upload lab reports to get plain-language summaries of key values.', accentClass: 'bg-blue-600' },
    { icon: MapPin, title: 'Nearby Hospitals', description: 'Locate clinics, hospitals, and pharmacies around you quickly.', accentClass: 'bg-red-600' },
    { icon: Activity, title: 'Workout & Diet Plans', description: 'Structured routines and meal plans tailored to your goals.', accentClass: 'bg-teal-600' },
    { icon: Shield, title: 'Emergency Contacts', description: 'Quick-access SOS contacts when urgent help is needed.', accentClass: 'bg-red-700' },
  ];

  const howItWorks = [
    { step: '01', title: 'Start in One Click', description: 'Open the prototype directly or sign in with email to begin.', icon: Users },
    { step: '02', title: 'Log Daily Vitals', description: 'Track water, sleep, steps, mood, and medications from one dashboard.', icon: TrendingUp },
    { step: '03', title: 'Review Summaries', description: 'Decode medical reports and spot trends in your daily habits.', icon: Sparkles },
    { step: '04', title: 'Stay Consistent', description: 'Build lasting routines with streaks, reminders, and milestones.', icon: Trophy },
  ];

  return (
    <div className="min-h-screen bg-brand-bg text-primary-custom overflow-x-hidden transition-colors duration-500">
      {/* ===== NAVBAR ===== */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-card-surface/85 backdrop-blur-xl border-b border-card-custom">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="bg-brand-gradient p-2 rounded-xl shadow-sm">
              <Heart className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg sm:text-xl font-extrabold tracking-tight select-none">
              <span className="text-brand-color">Arogya</span>
              <span className="text-primary-custom">Care</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5 mr-12">
            <button
              onClick={scrollToAuth}
              className="px-4 py-2 rounded-full bg-card-surface hover:bg-white/10 text-primary-custom text-sm font-semibold border border-card-custom transition-all"
            >
              Sign In
            </button>
            <button
              onClick={handlePrototypeStart}
              className="px-4 py-2 rounded-full bg-brand-gradient text-white text-sm font-semibold shadow-md hover:opacity-95 transition-all flex items-center gap-1.5"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Launch Prototype
            </button>
          </div>
        </div>
      </nav>

      {/* ===== HERO SECTION ===== */}
      <section className="relative pt-28 pb-20 lg:pt-36 lg:pb-28 px-4 overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Copy & Primary CTAs */}
          <div className="lg:col-span-7 text-left">
            <motion.div
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-card-surface border border-card-custom text-xs font-semibold text-secondary-custom mb-6"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Personal Health &amp; Wellness Platform
            </motion.div>

            <motion.h1
              className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-primary-custom mb-5 leading-[1.1]"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.05 }}
            >
              Your daily health,{' '}
              <span className="text-brand-color">organized in one place.</span>
            </motion.h1>

            <motion.p
              className="text-base sm:text-lg text-secondary-custom max-w-xl mb-8 leading-relaxed"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 }}
            >
              Track hydration, sleep, steps, medications, and mental wellness from a single dashboard — with plain-language lab report summaries and nearby hospital lookup.
            </motion.p>

            <motion.div
              className="flex flex-wrap items-center gap-3.5 mb-8"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.15 }}
            >
              <button
                onClick={handlePrototypeStart}
                className="group px-7 py-3.5 rounded-full bg-brand-gradient text-white font-bold text-base shadow-lg hover:opacity-95 transition-all flex items-center gap-2.5"
              >
                Launch Prototype
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={scrollToAuth}
                className="px-7 py-3.5 rounded-full bg-card-surface border border-card-custom text-primary-custom font-semibold text-base hover:border-brand-from/50 transition-all"
              >
                Sign In / Register
              </button>
            </motion.div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-secondary-custom">
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-500" /> Instant prototype access
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-500" /> 12+ health modules
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-500" /> Multi-language support
              </span>
            </div>
          </div>

          {/* Right Column: Clean Product Snapshot Card */}
          <motion.div
            className="lg:col-span-5"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="bg-card-surface border border-card-custom rounded-3xl p-6 shadow-2xl">
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-card-custom">
                <div>
                  <p className="text-xs font-semibold text-secondary-custom uppercase tracking-wider">Daily Overview</p>
                  <h3 className="text-lg font-bold text-primary-custom mt-0.5">Today&apos;s Vitals</h3>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-500 text-xs font-bold">
                  82% On Track
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5 mb-4">
                <div className="p-3.5 rounded-2xl bg-white/5 border border-card-custom">
                  <div className="flex items-center gap-2 text-cyan-500 mb-1.5">
                    <Droplets className="h-4 w-4" />
                    <span className="text-xs font-semibold">Hydration</span>
                  </div>
                  <p className="text-xl font-bold text-primary-custom">6 / 8</p>
                  <p className="text-[11px] text-secondary-custom">glasses today</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/5 border border-card-custom">
                  <div className="flex items-center gap-2 text-indigo-400 mb-1.5">
                    <Moon className="h-4 w-4" />
                    <span className="text-xs font-semibold">Sleep</span>
                  </div>
                  <p className="text-xl font-bold text-primary-custom">7h 30m</p>
                  <p className="text-[11px] text-secondary-custom">restful quality</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/5 border border-card-custom">
                  <div className="flex items-center gap-2 text-orange-400 mb-1.5">
                    <Footprints className="h-4 w-4" />
                    <span className="text-xs font-semibold">Steps</span>
                  </div>
                  <p className="text-xl font-bold text-primary-custom">6,840</p>
                  <p className="text-[11px] text-secondary-custom">of 10,000 goal</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/5 border border-card-custom">
                  <div className="flex items-center gap-2 text-emerald-400 mb-1.5">
                    <Pill className="h-4 w-4" />
                    <span className="text-xs font-semibold">Medications</span>
                  </div>
                  <p className="text-xl font-bold text-primary-custom">2 / 2</p>
                  <p className="text-[11px] text-secondary-custom">doses taken</p>
                </div>
              </div>

              <button
                onClick={handlePrototypeStart}
                className="w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-card-custom text-xs font-bold text-primary-custom transition-all flex items-center justify-center gap-2"
              >
                Open Interactive Dashboard <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ===== STATS BAR ===== */}
      <section className="py-12 border-y border-card-custom bg-card-surface/40">
        <div className="max-w-5xl mx-auto px-4 grid grid-cols-2 sm:grid-cols-4 gap-8">
          <StatCard value="12+" label="Health Trackers" delay={0} />
          <StatCard value="8" label="Supported Languages" delay={0.05} />
          <StatCard value="24/7" label="Wellness Assistant" delay={0.1} />
          <StatCard value="1-Click" label="Prototype Access" delay={0.15} />
        </div>
      </section>

      {/* ===== FEATURES GRID ===== */}
      <section id="features" className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <AnimatedSection className="text-center mb-14">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-card-surface border border-card-custom text-xs font-semibold text-brand-from mb-4">
              Core Modules
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-primary-custom mb-3">
              Everything you need in one{' '}
              <span className="text-brand-color">Health Suite</span>
            </h2>
            <p className="text-secondary-custom max-w-xl mx-auto text-sm sm:text-base">
              Built for everyday tracking—from hydration and medications to lab report summaries and emergency contacts.
            </p>
          </AnimatedSection>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {features.map((f, i) => (
              <FeatureCard key={f.title} {...f} delay={i * 0.03} />
            ))}
          </div>
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section className="py-20 px-4 bg-card-surface/30 border-t border-card-custom">
        <div className="max-w-5xl mx-auto">
          <AnimatedSection className="text-center mb-14">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-card-surface border border-card-custom text-xs font-semibold text-brand-from mb-4">
              <Clock className="h-3.5 w-3.5" /> Simple Workflow
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-primary-custom mb-3">
              How ArogyaCare Works
            </h2>
          </AnimatedSection>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {howItWorks.map((item, i) => (
              <AnimatedSection key={item.step} delay={i * 0.08}>
                <div className="text-center p-5 rounded-2xl bg-card-surface border border-card-custom h-full">
                  <div className="inline-flex p-3.5 rounded-xl bg-white/5 border border-card-custom mb-4">
                    <item.icon className="h-6 w-6 text-brand-from" />
                  </div>
                  <p className="text-brand-from font-bold text-xs tracking-widest mb-1">{item.step}</p>
                  <h3 className="text-base font-bold text-primary-custom mb-1.5">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-secondary-custom leading-relaxed">{item.description}</p>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* ===== INTEGRATED LOGIN & SIGNUP PORTAL ===== */}
      <section id="auth-portal" className="py-24 px-4 border-t border-card-custom scroll-mt-16">
        <div className="max-w-md mx-auto">
          <AnimatedSection className="text-center mb-8">
            <h2 className="text-3xl font-extrabold text-primary-custom mb-2">Access ArogyaCare</h2>
            <p className="text-sm text-secondary-custom">
              {isPrototypeMode
                ? 'Prototype mode is active — launch immediately or sign in with any email.'
                : 'Sign in, create an account, or explore as a guest.'}
            </p>
          </AnimatedSection>

          <div className="glass-card p-7 sm:p-8 relative overflow-hidden">
            {/* Prototype Quick-Start Banner */}
            {isPrototypeMode && (authMode === 'login' || authMode === 'signup') && (
              <div className="mb-6 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between gap-3">
                <div className="text-left">
                  <p className="text-xs font-bold text-emerald-500">Prototype Quick Access</p>
                  <p className="text-[11px] text-secondary-custom">Skip login and open the full app</p>
                </div>
                <button
                  type="button"
                  onClick={handlePrototypeStart}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all flex items-center gap-1.5 flex-shrink-0"
                >
                  <Play className="h-3 w-3 fill-current" /> Start Now
                </button>
              </div>
            )}

            {/* Email Sent view */}
            {authMode === 'email-sent' && (
              <motion.div className="text-center py-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="inline-flex items-center justify-center mb-5 p-4 rounded-full bg-emerald-500/15 border border-emerald-500/30">
                  <CheckCircle className="h-8 w-8 text-emerald-500" />
                </div>
                <h3 className="text-lg font-bold text-primary-custom mb-2">Check Your Inbox</h3>
                <p className="text-secondary-custom text-sm leading-relaxed mb-6">{authSuccess}</p>
                <button
                  onClick={() => switchAuthTo('login')}
                  className="text-xs font-bold text-brand-from hover:underline underline-offset-4"
                >
                  ← Return to Sign In
                </button>
              </motion.div>
            )}

            {/* Mandatory Signup Email Verification */}
            {authMode === 'signup-verify' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="text-center mb-6">
                  <div className="inline-flex p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/25 mb-3">
                    <Shield className="h-6 w-6 text-emerald-500" />
                  </div>
                  <h3 className="text-lg font-bold text-primary-custom">Verify Your Email</h3>
                  <p className="text-xs text-secondary-custom mt-1">
                    A 6-digit code was sent to <span className="text-primary-custom font-semibold">{email}</span>
                  </p>
                </div>
                <form onSubmit={handleSignupVerifyOtp} className="space-y-4">
                  <div className="flex justify-center gap-2">
                    {signupOtpCode.map((digit, i) => (
                      <input
                        key={i}
                        ref={el => { signupOtpRefs.current[i] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={e => handleSignupOtpChange(i, e.target.value)}
                        onKeyDown={e => handleSignupOtpKeyDown(i, e)}
                        className="w-11 h-12 text-center text-xl font-bold bg-white/5 border border-card-custom rounded-xl text-primary-custom focus:border-emerald-400 outline-none transition-all"
                        placeholder="·"
                      />
                    ))}
                  </div>
                  {authError && (
                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" /> {authError}
                    </div>
                  )}
                  {authSuccess && !authError && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 flex-shrink-0" /> {authSuccess}
                    </div>
                  )}
                  <button type="submit" disabled={isSubmitting} className="w-full py-3 btn-brand rounded-xl text-sm disabled:opacity-50">
                    {isSubmitting ? 'Verifying...' : 'Verify & Continue'}
                  </button>
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={handleResendSignupOtp}
                      disabled={resendCooldown > 0 || isSubmitting}
                      className="text-xs font-bold text-brand-from hover:underline disabled:text-secondary-custom disabled:cursor-not-allowed"
                    >
                      {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend Code'}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}

            {/* OTP Verify view */}
            {authMode === 'otp-verify' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <button onClick={() => switchAuthTo('otp-send')} className="flex items-center text-secondary-custom hover:text-primary-custom text-xs mb-5 transition-colors">
                  <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back
                </button>
                <div className="text-center mb-6">
                  <div className="inline-flex p-3 rounded-2xl bg-white/5 border border-card-custom mb-3">
                    <KeyRound className="h-6 w-6 text-brand-from" />
                  </div>
                  <h3 className="text-lg font-bold text-primary-custom">Enter OTP Code</h3>
                  <p className="text-xs text-secondary-custom mt-1">
                    {authSuccess || `Verification code sent to ${email}`}
                  </p>
                </div>
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="flex justify-center gap-2">
                    {otpCode.map((digit, i) => (
                      <input
                        key={i}
                        ref={el => { otpRefs.current[i] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={e => handleOtpChange(i, e.target.value)}
                        onKeyDown={e => handleOtpKeyDown(i, e)}
                        className="w-11 h-12 text-center text-xl font-bold bg-white/5 border border-card-custom rounded-xl text-primary-custom focus:border-brand-from outline-none transition-all"
                        placeholder="·"
                      />
                    ))}
                  </div>
                  {authError && (
                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" /> {authError}
                    </div>
                  )}
                  <button type="submit" disabled={isSubmitting} className="w-full py-3 btn-brand rounded-xl text-sm disabled:opacity-50">
                    Verify Code
                  </button>
                </form>
              </motion.div>
            )}

            {/* OTP Send view */}
            {authMode === 'otp-send' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <button onClick={() => switchAuthTo('login')} className="flex items-center text-secondary-custom hover:text-primary-custom text-xs mb-5 transition-colors">
                  <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back
                </button>
                <div className="text-center mb-6">
                  <div className="inline-flex p-3 rounded-2xl bg-white/5 border border-card-custom mb-3">
                    <Send className="h-6 w-6 text-brand-from" />
                  </div>
                  <h3 className="text-lg font-bold text-primary-custom">{t('oneTimePassword')}</h3>
                  <p className="text-xs text-secondary-custom mt-1">{t('accessSecurely')}</p>
                </div>
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-secondary-custom uppercase mb-1 tracking-wider">{t('emailAddress')}</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-secondary-custom" />
                      <input
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-card-custom rounded-xl text-sm focus:border-brand-from outline-none text-primary-custom transition-all"
                      />
                    </div>
                  </div>
                  {authError && (
                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" /> {authError}
                    </div>
                  )}
                  <button type="submit" disabled={isSubmitting} className="w-full py-3 btn-brand rounded-xl text-sm disabled:opacity-50 flex items-center justify-center gap-2">
                    {t('sendCode')} <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </motion.div>
            )}

            {/* Forgot Password view */}
            {authMode === 'forgot' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <button onClick={() => switchAuthTo('login')} className="flex items-center text-secondary-custom hover:text-primary-custom text-xs mb-5 transition-colors">
                  <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back
                </button>
                <div className="text-center mb-6">
                  <div className="inline-flex p-3 rounded-2xl bg-white/5 border border-card-custom mb-3">
                    <Lock className="h-6 w-6 text-brand-from" />
                  </div>
                  <h3 className="text-lg font-bold text-primary-custom">{t('resetAccount')}</h3>
                  <p className="text-xs text-secondary-custom mt-1">{t('receiveInstructions')}</p>
                </div>
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-secondary-custom uppercase mb-1 tracking-wider">{t('emailAddress')}</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-secondary-custom" />
                      <input
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-card-custom rounded-xl text-sm focus:border-brand-from outline-none text-primary-custom transition-all"
                      />
                    </div>
                  </div>
                  {authError && (
                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" /> {authError}
                    </div>
                  )}
                  <button type="submit" disabled={isSubmitting} className="w-full py-3 btn-brand rounded-xl text-sm disabled:opacity-50">
                    Send Link
                  </button>
                </form>
              </motion.div>
            )}

            {/* Standard Login / Signup Forms */}
            {(authMode === 'login' || authMode === 'signup') && (
              <div className="space-y-5">
                {/* Switcher Tab */}
                <div className="relative flex bg-white/5 border border-card-custom rounded-full p-1">
                  <motion.div
                    className="absolute top-1 bottom-1 rounded-full bg-brand-gradient"
                    layoutId="portal-tab"
                    style={{
                      left: authMode === 'login' ? '4px' : '50%',
                      right: authMode === 'login' ? '50%' : '4px'
                    }}
                  />
                  <button
                    onClick={() => switchAuthTo('login')}
                    className={`flex-1 z-10 py-2 text-xs font-bold transition-colors ${authMode === 'login' ? 'text-white' : 'text-secondary-custom hover:text-primary-custom'}`}
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => switchAuthTo('signup')}
                    className={`flex-1 z-10 py-2 text-xs font-bold transition-colors ${authMode === 'signup' ? 'text-white' : 'text-secondary-custom hover:text-primary-custom'}`}
                  >
                    Register
                  </button>
                </div>

                {authError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 flex-shrink-0" /> {authError}
                  </div>
                )}

                <form onSubmit={authMode === 'login' ? handleLoginSubmit : handleSignupSubmit} className="space-y-4">
                  <AnimatePresence>
                    {authMode === 'signup' && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                        <label className="block text-[10px] font-bold text-secondary-custom uppercase mb-1 tracking-wider">{t('fullName')}</label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-secondary-custom" />
                          <input
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="Krishna Thakkar"
                            className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-card-custom rounded-xl text-sm focus:border-brand-from outline-none text-primary-custom transition-all"
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div>
                    <label className="block text-[10px] font-bold text-secondary-custom uppercase mb-1 tracking-wider">{t('email')}</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-secondary-custom" />
                      <input
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-card-custom rounded-xl text-sm focus:border-brand-from outline-none text-primary-custom transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-[10px] font-bold text-secondary-custom uppercase tracking-wider">{t('password')}</label>
                      {authMode === 'login' && (
                        <button type="button" onClick={() => switchAuthTo('forgot')} className="text-[10px] font-bold text-brand-from hover:underline">
                          Forgot?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-secondary-custom" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="Min. 6 characters"
                        className="w-full pl-10 pr-10 py-2.5 bg-white/5 border border-card-custom rounded-xl text-sm focus:border-brand-from outline-none text-primary-custom transition-all"
                      />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-custom hover:text-primary-custom">
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {authMode === 'signup' && password && (
                      <div className="mt-2 space-y-1">
                        <div className="flex justify-between text-[9px] font-semibold text-secondary-custom">
                          <span>{t('securityIndex')}</span>
                          <span>{passwordStrength.label}</span>
                        </div>
                        <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                          <div className={`h-full ${passwordStrength.color} transition-all duration-300`} style={{ width: passwordStrength.width }} />
                        </div>
                      </div>
                    )}
                  </div>

                  <AnimatePresence>
                    {authMode === 'signup' && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-1">
                        <label className="block text-[10px] font-bold text-secondary-custom uppercase tracking-wider">{t('gender')}</label>
                        <div className="flex gap-2">
                          {(['male', 'female', 'other'] as const).map(g => (
                            <button
                              key={g}
                              type="button"
                              onClick={() => setGender(g)}
                              className={`flex-1 py-2 text-xs font-semibold rounded-lg border transition-all ${
                                gender === g
                                  ? 'bg-brand-gradient text-white border-transparent'
                                  : 'bg-white/5 border-card-custom text-secondary-custom hover:text-primary-custom'
                              }`}
                            >
                              {t(g)}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <button type="submit" disabled={isSubmitting} className="w-full py-3 btn-brand rounded-xl text-sm disabled:opacity-50 flex items-center justify-center gap-2">
                    {isSubmitting ? 'Signing in...' : authMode === 'login' ? t('signIn') : t('registerAccount')}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-card-custom" />
                  <span className="flex-shrink mx-4 text-[10px] font-bold text-secondary-custom uppercase tracking-widest">{t('alternative')}</span>
                  <div className="flex-grow border-t border-card-custom" />
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    className="w-full py-2.5 bg-white/5 hover:bg-white/10 border border-card-custom text-primary-custom font-semibold rounded-xl text-xs flex items-center justify-center gap-2 transition-all"
                  >
                    <Chrome className="h-4 w-4 text-blue-500" /> {t('signInWithGoogle')}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchAuthTo('otp-send')}
                    className="w-full py-2.5 bg-white/5 border border-card-custom hover:bg-white/10 text-primary-custom font-semibold rounded-xl text-xs flex items-center justify-center gap-2 transition-all"
                  >
                    <KeyRound className="h-4 w-4 text-brand-from" /> {t('emailVerificationOtp')}
                  </button>
                  <button
                    type="button"
                    onClick={handlePrototypeStart}
                    className="w-full py-2 bg-transparent text-secondary-custom hover:text-primary-custom font-semibold text-xs transition-all text-center"
                  >
                    {t('continueAsGuest')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="border-t border-card-custom py-10 px-4 bg-card-surface/30 text-center">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="bg-brand-gradient p-1.5 rounded-lg">
              <Heart className="h-4 w-4 text-white" />
            </div>
            <span className="font-extrabold text-sm tracking-wide">
              <span className="text-brand-color">Arogya</span><span className="text-primary-custom">Care</span>
            </span>
          </div>
          <p className="text-xs text-secondary-custom">
            Built by <span className="text-primary-custom font-semibold">Abhijit &amp; Krishna</span>
          </p>
          <p className="text-xs text-secondary-custom">© {new Date().getFullYear()} ArogyaCare. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
