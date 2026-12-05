import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, BriefcaseBusiness, GraduationCap, ShieldCheck } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { ErrorNotice, Field, SuccessNotice } from '../components/Ui.jsx';

function AuthFrame({ children, aside = true }) {
  return (
    <main className="auth-page">
      <header className="auth-top"><Link to="/" className="brand-lockup"><span className="brand-mark"><span /></span><span>career<span className="brand-light">bridge</span></span></Link><Link to="/" className="quiet-link">Explore open roles <ArrowRight size={15} /></Link></header>
      <div className={`auth-grid${aside ? '' : ' auth-grid-single'}`}>
        {aside && <section className="auth-aside">
          <div className="auth-aside-label">CAREER, WITH A CLEAR NEXT STEP</div>
          <h1>Make the work you’ve done<br /><em>visible.</em></h1>
          <p>One place to build your profile, find relevant opportunities, and track each step toward a placement.</p>
          <div className="auth-aside-proof"><span><GraduationCap size={17} /> Student profiles</span><span><BriefcaseBusiness size={17} /> Verified opportunities</span><span><ShieldCheck size={17} /> Private applications</span></div>
          <div className="auth-photo" role="img" aria-label="Students collaborating around a laptop" />
        </section>}
        <section className="auth-panel">{children}</section>
      </div>
      <footer className="auth-footer"><span>Career Bridge</span><span>Student placement workspace</span></footer>
    </main>
  );
}

export function LandingPage() {
  const [opportunities, setOpportunities] = useState([]);
  const [error, setError] = useState(null);
  useEffect(() => {
    api.get('/opportunities/public', { params: { limit: 4, deadline: 'open' } })
      .then(({ data }) => setOpportunities(data.items))
      .catch(setError);
  }, []);
  return (
    <main className="landing-page">
      <header className="landing-nav"><Link to="/" className="brand-lockup"><span className="brand-mark"><span /></span><span>career<span className="brand-light">bridge</span></span></Link><nav><a href="#open-roles">Open roles</a><Link to="/login">Sign in</Link><Link to="/register" className="button button-dark button-small">Create account <ArrowRight size={15} /></Link></nav></header>
      <section className="landing-hero">
        <div className="landing-copy"><div className="eyebrow">A clearer route from campus to career</div><h1>Your next step<br />starts <em>here.</em></h1><p>Build a profile employers can understand. Find roles that fit. Keep every application moving in one place.</p><div className="landing-actions"><Link className="button button-dark" to="/register">Build your profile <ArrowRight size={17} /></Link><a className="button button-line" href="#open-roles">Browse opportunities</a></div><div className="landing-note"><span className="status-dot" /> A shared workspace for students and placement teams</div></div>
        <div className="landing-visual"><div className="visual-caption"><span>CAREER BRIDGE / 01</span><strong>From preparation<br />to placement.</strong></div><div className="visual-stat"><GraduationCap size={20} /><span>Profile</span><i /><span>Opportunity</span><i /><span>Outcome</span></div></div>
      </section>
      <section id="open-roles" className="public-opportunities"><div className="section-heading"><div><div className="eyebrow">CURRENT OPENINGS</div><h2>Opportunities with room to grow</h2></div><Link to="/login" className="text-link">See all roles <ArrowRight size={16} /></Link></div>
        <div className="public-role-list">{opportunities.length ? opportunities.map((item) => <article className="public-role" key={item._id}><div className="company-avatar">{item.company?.name?.slice(0, 1) || 'C'}</div><div className="public-role-main"><strong>{item.title}</strong><span>{item.company?.name} · {item.location || item.workMode}</span></div><span className="type-label">{item.type}</span><Link aria-label={`Sign in to view ${item.title}`} to="/login" className="icon-link"><ArrowRight size={17} /></Link></article>) : <div className="public-empty">{error ? 'Open roles are temporarily unavailable.' : 'No open roles are published right now.'}</div>}</div>
      </section>
      <footer className="landing-footer"><span>Career Bridge</span><span>Built for thoughtful career moves.</span><Link to="/register">Start your profile <ArrowRight size={15} /></Link></footer>
    </main>
  );
}

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError(null);
    try {
      const user = await signIn(form);
      navigate(user.role === 'admin' ? '/admin' : '/student', { replace: true });
    } catch (issue) { setError(issue); } finally { setBusy(false); }
  }
  return <AuthFrame><div className="auth-form-head"><div className="eyebrow">WELCOME BACK</div><h2>Sign in to your space</h2><p>Use your Career Bridge account to continue.</p></div><ErrorNotice error={error} /><form className="form-stack" onSubmit={submit}><Field label="Email address"><input autoComplete="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@college.edu" /></Field><Field label="Password"><input autoComplete="current-password" type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Enter your password" /></Field><div className="form-inline"><Link to="/forgot-password">Forgot password?</Link></div><button className="button button-dark button-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={16} /></button></form><div className="auth-switch">New to Career Bridge? <Link to="/register">Create an account</Link></div></AuthFrame>;
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(null);
    try { await register(form); navigate('/student', { replace: true }); } catch (issue) { setError(issue); } finally { setBusy(false); }
  }
  return <AuthFrame><div className="auth-form-head"><div className="eyebrow">YOUR CAREER STARTS HERE</div><h2>Create a student account</h2><p>Set up your profile and keep your applications together.</p></div><ErrorNotice error={error} /><form className="form-stack" onSubmit={submit}><Field label="Full name"><input autoComplete="name" required minLength="2" maxLength="100" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field><Field label="College email"><input autoComplete="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field><Field label="Phone (optional)"><input autoComplete="tel" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field><Field label="Password"><input autoComplete="new-password" type="password" required minLength="8" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field><button className="button button-dark button-full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'} <ArrowRight size={16} /></button></form><div className="auth-switch">Already registered? <Link to="/login">Sign in</Link></div></AuthFrame>;
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState(''); const [error, setError] = useState(null); const [sent, setSent] = useState(false); const [busy, setBusy] = useState(false);
  async function submit(event) { event.preventDefault(); setBusy(true); setError(null); try { await api.post('/auth/forgot-password', { email }); setSent(true); } catch (issue) { setError(issue); } finally { setBusy(false); } }
  return <AuthFrame aside={false}><div className="auth-form-head"><div className="eyebrow">ACCOUNT RECOVERY</div><h2>Reset your password</h2><p>We’ll send a reset link if that address has an account.</p></div>{error && <ErrorNotice error={error} />}{sent ? <SuccessNotice>If an account matches that email, reset instructions are on the way.</SuccessNotice> : <form className="form-stack" onSubmit={submit}><Field label="Email address"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field><button className="button button-dark button-full" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button></form>}<div className="auth-switch"><Link to="/login">Back to sign in</Link></div></AuthFrame>;
}

export function ResetPasswordPage() {
  const { token } = useParams(); const navigate = useNavigate(); const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [error, setError] = useState(null); const [busy, setBusy] = useState(false);
  async function submit(event) { event.preventDefault(); if (password !== confirm) { setError(new Error('Passwords do not match.')); return; } setBusy(true); setError(null); try { await api.post('/auth/reset-password', { token, password }); navigate('/login', { state: { message: 'Password updated. Sign in with your new password.' } }); } catch (issue) { setError(issue); } finally { setBusy(false); } }
  return <AuthFrame aside={false}><div className="auth-form-head"><div className="eyebrow">ACCOUNT RECOVERY</div><h2>Choose a new password</h2></div><ErrorNotice error={error} /><form className="form-stack" onSubmit={submit}><Field label="New password"><input type="password" minLength="8" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field><Field label="Confirm password"><input type="password" minLength="8" required value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field><button className="button button-dark button-full" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button></form></AuthFrame>;
}