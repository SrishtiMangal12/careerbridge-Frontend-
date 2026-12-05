import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowDownToLine, ArrowRight, Bell, BriefcaseBusiness, Check, CheckCircle2, Clock3, FileUp, LoaderCircle, Search, Trash2 } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { EmptyState, ErrorNotice, Field, Loading, PageHeading, StatTile, SuccessNotice } from '../components/Ui.jsx';

function useLoad(url, params) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: null }));
    api.get(url, { params }).then(({ data }) => {
      if (active) setState({ data, error: null, loading: false });
    }).catch((error) => {
      if (active) setState({ data: null, error, loading: false });
    });
    return () => { active = false; };
  }, [url, JSON.stringify(params || {}), version]);
  return { ...state, refresh: () => setVersion((value) => value + 1) };
}

function prettyDate(value) {
  return value ? new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Not set';
}

export function StudentDashboard() {
  const { data, error, loading } = useLoad('/analytics/dashboard');
  if (loading) return <Loading />;
  return <>
    <PageHeading eyebrow="STUDENT WORKSPACE" title={`Good to see you${data?.completion?.name ? `, ${data.completion.name}` : ''}.`} description="A clear view of your profile, applications, and next opportunities." />
    <ErrorNotice error={error} />
    {data && <>
      <div className="stats-grid">
        <StatTile label="Profile completion" value={`${data.completion.percentage}%`} note="Keep your details current" />
        <StatTile label="Applications" value={data.counts.applications} note="Submitted applications" tone="coral" />
        <StatTile label="In progress" value={data.counts.shortlisted + data.counts.interview} note="Shortlisted or interviewing" tone="gold" />
        <StatTile label="Recommended" value={data.counts.recommended} note="Open matches for you" tone="sage" />
      </div>
      <div className="dashboard-grid">
        <section className="section-panel"><div className="panel-heading"><div><div className="eyebrow">MATCHED TO YOUR PROFILE</div><h2>Recommended opportunities</h2></div><Link to="/student/recommendations" className="text-link">View all <ArrowRight size={15} /></Link></div>
          {data.recommended?.length ? <div className="compact-list">{data.recommended.map((item) => <Link className="compact-row" key={item._id} to="/student/opportunities"><span className="company-avatar">{item.company?.name?.slice(0, 1) || 'C'}</span><span className="row-main"><strong>{item.title}</strong><small>{item.company?.name} · {item.location || item.workMode}</small></span><span className="match-score">{item.skillMatch?.percentage ?? 0}% match</span></Link>)}</div> : <EmptyState title="No recommendations yet" message="Complete your profile and add skills to get relevant matches." />}
        </section>
        <section className="section-panel"><div className="panel-heading"><div><div className="eyebrow">APPLICATION TRACKER</div><h2>Recent applications</h2></div><Link to="/student/applications" className="text-link">Track all <ArrowRight size={15} /></Link></div>
          {data.recentApplications?.length ? <div className="compact-list">{data.recentApplications.map((item) => <div className="compact-row" key={item._id}><span className="row-main"><strong>{item.opportunity?.title}</strong><small>{item.opportunity?.company?.name} · {prettyDate(item.createdAt)}</small></span><span className={`status-pill status-${item.status?.toLowerCase()}`}>{item.status}</span></div>)}</div> : <EmptyState title="Your applications will appear here" message="Apply to an eligible opportunity to start tracking progress." />}
        </section>
      </div>
      <section className="section-panel section-spaced"><div className="panel-heading"><div><div className="eyebrow">COMING UP</div><h2>Application deadlines</h2></div><Link to="/student/opportunities" className="text-link">Browse opportunities <ArrowRight size={15} /></Link></div>
        {data.deadlines?.length ? <div className="deadline-grid">{data.deadlines.map((item) => <article className="deadline-item" key={item._id}><Clock3 size={17} /><div><strong>{item.title}</strong><span>{item.company?.name} · closes {prettyDate(item.deadline)}</span></div></article>)}</div> : <EmptyState title="No upcoming deadlines" message="New open opportunities will show up here." />}
      </section>
    </>}
  </>;
}

export function ProfilePage() {
  const { data, error, loading, refresh } = useLoad('/profile');
  const [form, setForm] = useState(null); const [notice, setNotice] = useState(''); const [saveError, setSaveError] = useState(null); const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setForm({ ...data.user, ...data.profile }); }, [data]);
  if (loading || !form) return <Loading label="Loading your profile" />;
  async function save(event) {
    event.preventDefault(); setBusy(true); setNotice(''); setSaveError(null);
    const body = {
      name: form.name,
      phone: form.phone,
      enrollmentNumber: form.enrollmentNumber,
      college: form.college,
      course: form.course,
      branch: form.branch,
      semester: form.semester ? Number(form.semester) : undefined,
      graduationYear: form.graduationYear ? Number(form.graduationYear) : undefined,
      activeBacklogs: form.activeBacklogs === '' || form.activeBacklogs == null ? undefined : Number(form.activeBacklogs),
      totalBacklogs: form.totalBacklogs === '' || form.totalBacklogs == null ? undefined : Number(form.totalBacklogs),
      technicalSkills: form.technicalSkills || [],
      softSkills: form.softSkills || [],
      projects: (form.projects || []).filter((project) => project.title?.trim()),
      certifications: (form.certifications || []).filter((certification) => certification.name?.trim()),
      linkedin: form.linkedin,
      github: form.github,
      portfolio: form.portfolio,
    };
    try { await api.patch('/profile', body); setNotice('Profile saved.'); refresh(); } catch (issue) { setSaveError(issue); } finally { setBusy(false); }
  }
  async function uploadFile(path, field, file) {
    if (!file) return;
    const body = new FormData(); body.append(field, file); setNotice(''); setSaveError(null);
    try { await api.post(path, body); setNotice(path.includes('resume') ? 'Resume uploaded.' : 'Photo updated.'); refresh(); } catch (issue) { setSaveError(issue); }
  }
  async function runAction(path, method = 'post', body) {
    setNotice(''); setSaveError(null);
    try { const result = await api[method](path, body); setNotice(result.message || 'Updated.'); refresh(); return result.data; } catch (issue) { setSaveError(issue); return null; }
  }
  return <>
    <PageHeading eyebrow="YOUR PROFILE" title="Make your experience easy to see." description="A complete profile helps the placement team and matching engine understand what you bring." />
    <ErrorNotice error={error || saveError} />{notice && <SuccessNotice>{notice}</SuccessNotice>}
    <div className="profile-progress"><div><span>Profile completion</span><strong>{data.completion.percentage}%</strong></div><div className="progress-track"><i style={{ width: `${data.completion.percentage}%` }} /></div></div>
    <div className="profile-photo-row"><span className="avatar profile-avatar">{form.profilePhoto ? <img src={form.profilePhoto} alt="Profile" /> : form.name?.slice(0, 1)?.toUpperCase()}</span><div className="row-main"><strong>Profile photo</strong><small>JPG, PNG, or WEBP · maximum 2 MB</small></div><label className="button button-line upload-button"><FileUp size={15} /> Change photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => uploadFile('/profile/photo', 'photo', event.target.files?.[0])} /></label></div>
    <form className="section-panel form-panel" onSubmit={save}>
      <div className="panel-heading"><div><div className="eyebrow">PERSONAL & ACADEMIC</div><h2>Profile details</h2></div><button className="button button-dark" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button></div>
      <div className="form-grid">
        <Field label="Full name"><input value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
        <Field label="Phone"><input value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
        <Field label="Enrollment number"><input value={form.enrollmentNumber || ''} onChange={(e) => setForm({ ...form, enrollmentNumber: e.target.value })} /></Field>
        <Field label="College"><input value={form.college || ''} onChange={(e) => setForm({ ...form, college: e.target.value })} /></Field>
        <Field label="Course"><input value={form.course || ''} onChange={(e) => setForm({ ...form, course: e.target.value })} /></Field>
        <Field label="Branch"><input value={form.branch || ''} onChange={(e) => setForm({ ...form, branch: e.target.value })} /></Field>
        <Field label="Semester"><input type="number" min="1" max="12" value={form.semester || ''} onChange={(e) => setForm({ ...form, semester: e.target.value })} /></Field>
        <Field label="Graduation year"><input type="number" min="2000" max="2100" value={form.graduationYear || ''} onChange={(e) => setForm({ ...form, graduationYear: e.target.value })} /></Field>
        <Field label="Active backlogs"><input type="number" min="0" value={form.activeBacklogs ?? ''} onChange={(e) => setForm({ ...form, activeBacklogs: e.target.value })} /></Field>
        <Field label="Total backlogs"><input type="number" min="0" value={form.totalBacklogs ?? ''} onChange={(e) => setForm({ ...form, totalBacklogs: e.target.value })} /></Field>
        <Field label="LinkedIn URL"><input type="url" value={form.linkedin || ''} onChange={(e) => setForm({ ...form, linkedin: e.target.value })} /></Field>
        <Field label="GitHub URL"><input type="url" value={form.github || ''} onChange={(e) => setForm({ ...form, github: e.target.value })} /></Field>
        <Field label="Portfolio URL" className="span-2"><input type="url" value={form.portfolio || ''} onChange={(e) => setForm({ ...form, portfolio: e.target.value })} /></Field>
        <div className="repeatable-editor span-2"><div className="repeatable-heading"><div><strong>Projects</strong><small>Show the work and tools you have used.</small></div><button type="button" className="button button-line button-small" onClick={() => setForm({ ...form, projects: [...(form.projects || []), { title: '', description: '', link: '', technologies: [] }] })}>Add project</button></div>{(form.projects || []).map((project, index) => <div className="repeatable-row" key={project._id || `project-${index}`}><Field label="Project title"><input value={project.title || ''} onChange={(event) => setForm({ ...form, projects: form.projects.map((item, itemIndex) => itemIndex === index ? { ...item, title: event.target.value } : item) })} /></Field><Field label="Project link"><input value={project.link || ''} onChange={(event) => setForm({ ...form, projects: form.projects.map((item, itemIndex) => itemIndex === index ? { ...item, link: event.target.value } : item) })} /></Field><Field label="Description" className="span-2"><textarea rows="2" value={project.description || ''} onChange={(event) => setForm({ ...form, projects: form.projects.map((item, itemIndex) => itemIndex === index ? { ...item, description: event.target.value } : item) })} /></Field><Field label="Technologies (comma separated)" className="span-2"><input value={(project.technologies || []).join(', ')} onChange={(event) => setForm({ ...form, projects: form.projects.map((item, itemIndex) => itemIndex === index ? { ...item, technologies: event.target.value.split(',').map((skill) => skill.trim()).filter(Boolean) } : item) })} /></Field><button type="button" className="text-button danger-text" onClick={() => setForm({ ...form, projects: form.projects.filter((_, itemIndex) => itemIndex !== index) })}>Remove project</button></div>)}</div>
        <div className="repeatable-editor span-2"><div className="repeatable-heading"><div><strong>Certifications</strong><small>Include relevant credentials and completion year.</small></div><button type="button" className="button button-line button-small" onClick={() => setForm({ ...form, certifications: [...(form.certifications || []), { name: '', issuer: '', year: '', link: '' }] })}>Add certification</button></div>{(form.certifications || []).map((certification, index) => <div className="repeatable-row" key={certification._id || `certification-${index}`}><Field label="Certification"><input value={certification.name || ''} onChange={(event) => setForm({ ...form, certifications: form.certifications.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item) })} /></Field><Field label="Issuer"><input value={certification.issuer || ''} onChange={(event) => setForm({ ...form, certifications: form.certifications.map((item, itemIndex) => itemIndex === index ? { ...item, issuer: event.target.value } : item) })} /></Field><Field label="Year"><input type="number" min="1950" max="2100" value={certification.year || ''} onChange={(event) => setForm({ ...form, certifications: form.certifications.map((item, itemIndex) => itemIndex === index ? { ...item, year: event.target.value } : item) })} /></Field><Field label="Credential link"><input value={certification.link || ''} onChange={(event) => setForm({ ...form, certifications: form.certifications.map((item, itemIndex) => itemIndex === index ? { ...item, link: event.target.value } : item) })} /></Field><button type="button" className="text-button danger-text" onClick={() => setForm({ ...form, certifications: form.certifications.filter((_, itemIndex) => itemIndex !== index) })}>Remove certification</button></div>)}</div>
        <Field label="Technical skills (comma separated)" className="span-2"><input value={(form.technicalSkills || []).join(', ')} onChange={(e) => setForm({ ...form, technicalSkills: e.target.value.split(',').map((skill) => skill.trim()).filter(Boolean) })} placeholder="JavaScript, React, SQL" /></Field>
        <Field label="Soft skills (comma separated)" className="span-2"><input value={(form.softSkills || []).join(', ')} onChange={(e) => setForm({ ...form, softSkills: e.target.value.split(',').map((skill) => skill.trim()).filter(Boolean) })} placeholder="Communication, teamwork" /></Field>
      </div>
    </form>
    <section className="section-panel section-spaced"><div className="panel-heading"><div><div className="eyebrow">RESUME & SKILLS</div><h2>Resume management</h2></div><label className="button button-line upload-button"><FileUp size={16} /> Upload resume<input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => uploadFile('/profile/resume', 'resume', e.target.files?.[0])} /></label></div>
      {form.resume?.storedName ? <div className="resume-row"><span className="file-symbol"><FileUp size={19} /></span><span className="row-main"><strong>{form.resume.originalName}</strong><small>Added {prettyDate(form.resume.uploadedAt)} · {(form.resume.size / 1024).toFixed(0)} KB</small></span><a className="icon-button" href={`${import.meta.env.VITE_API_URL || '/api'}/profile/resume/download`} onClick={async (event) => { event.preventDefault(); try { const blob = await api.get('/profile/resume/download', { responseType: 'blob' }); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = form.resume.originalName; anchor.click(); URL.revokeObjectURL(url); } catch (issue) { setSaveError(issue); } }} title="Download resume"><ArrowDownToLine size={17} /></a><button type="button" className="icon-button danger-icon" title="Remove resume" onClick={() => runAction('/profile/resume', 'delete')}><Trash2 size={17} /></button><button type="button" className="button button-line" onClick={() => runAction('/profile/resume/extract-skills')}>Extract skills</button></div> : <p className="muted-copy">Upload a PDF or DOCX file to apply and extract skills from your resume.</p>}
      {form.pendingSkillSuggestions?.length > 0 && <div className="suggestion-box"><div><strong>Suggested skills</strong><span>Confirm the skills you want on your profile.</span></div><div className="skill-chips">{form.pendingSkillSuggestions.map((skill) => <span key={skill}>{skill}</span>)}</div><div className="button-row"><button type="button" className="button button-dark" onClick={() => runAction('/profile/skills/accept', 'post', { skills: form.pendingSkillSuggestions })}><Check size={16} /> Add all</button><button type="button" className="button button-line" onClick={() => runAction('/profile/skills/suggestions', 'delete')}>Dismiss</button></div></div>}
    </section>
  </>;
}

export function OpportunitiesPage({ recommended = false }) {
  const [search, setSearch] = useState(''); const [type, setType] = useState(''); const [notice, setNotice] = useState(''); const [actionError, setActionError] = useState(null); const [version, setVersion] = useState(0);
  const params = { q: search || undefined, type: type || undefined, page: 1, limit: 30, ...(recommended ? { sort: 'match', deadline: 'open' } : {}) };
  const { data, error, loading } = useLoad(recommended ? '/opportunities/recommendations' : '/opportunities', params);
  useEffect(() => { if (version) window.scrollTo({ top: 0, behavior: 'smooth' }); }, [version]);
  async function apply(id) {
    setActionError(null); setNotice('');
    try { await api.post('/applications', { opportunityId: id }); setNotice('Application submitted.'); setVersion((v) => v + 1); }
    catch (issue) { setActionError(issue); }
  }
  return <>
    <PageHeading eyebrow={recommended ? 'PERSONALIZED MATCHES' : 'OPEN ROLES'} title={recommended ? 'Worth a closer look.' : 'Find your next opportunity.'} description={recommended ? 'Open roles ranked by how your technical skills align.' : 'Filter open roles and check eligibility before applying.'} />
    {notice && <SuccessNotice>{notice}</SuccessNotice>}<ErrorNotice error={actionError || error} />
    <div className="filter-bar"><label className="search-field"><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search role, company, location" /></label><select value={type} onChange={(e) => setType(e.target.value)}><option value="">All role types</option><option value="placement">Placement</option><option value="internship">Internship</option></select><span className="result-count">{data?.total ?? '—'} roles</span></div>
    {loading ? <Loading label="Finding opportunities" /> : data?.items?.length ? <div className="opportunity-grid">{data.items.map((item) => <article className="opportunity-card" key={item._id}><div className="opportunity-card-top"><span className="company-avatar">{item.company?.name?.slice(0, 1) || 'C'}</span><span className="type-label">{item.type}</span></div><div className="eyebrow">{item.company?.name || 'Company'}</div><h2>{item.title}</h2><p>{item.description || 'Explore the role and review its selection process.'}</p><div className="opportunity-meta"><span>{item.location || item.workMode}</span><span>Closes {prettyDate(item.deadline)}</span></div>{item.skillMatch && <div className="match-meter"><span>Skill match</span><strong>{item.skillMatch.percentage}%</strong><div className="progress-track"><i style={{ width: `${item.skillMatch.percentage}%` }} /></div>{item.skillMatch.missing?.length > 0 && <small>To build: {item.skillMatch.missing.slice(0, 3).join(', ')}</small>}</div>}{item.eligibility?.reasons?.length > 0 && <div className="eligibility-note">{item.eligibility.reasons[0]}</div>}<button type="button" className="button button-dark button-full" disabled={!item.eligibility?.eligible || item.hasApplied} onClick={() => apply(item._id)}>{item.hasApplied ? 'Application submitted' : item.eligibility?.eligible ? 'Apply now' : 'Not eligible'} <ArrowRight size={15} /></button></article>)}</div> : <EmptyState title="No opportunities match these filters" message="Try clearing a filter or check back when new roles are published." />}
  </>;
}

export function ApplicationsPage() {
  const { data, error, loading } = useLoad('/applications/mine');
  if (loading) return <Loading />;
  return <><PageHeading eyebrow="APPLICATION TRACKER" title="Your applications, in one place." description="Follow status changes and review the opportunities you’ve applied for." /><ErrorNotice error={error} />
    {data?.length ? <div className="section-panel table-wrap"><table><thead><tr><th>Opportunity</th><th>Company</th><th>Applied</th><th>Skill match</th><th>Status</th></tr></thead><tbody>{data.map((item) => <tr key={item._id}><td><strong>{item.opportunity?.title}</strong><small>{item.opportunity?.type}</small></td><td>{item.opportunity?.company?.name}</td><td>{prettyDate(item.createdAt)}</td><td>{item.skillMatch?.percentage ?? 0}%</td><td><span className={`status-pill status-${item.status?.toLowerCase()}`}>{item.status}</span></td></tr>)}</tbody></table></div> : <section className="section-panel"><EmptyState title="No applications yet" message="When you apply to an eligible role, it will appear here with its status history." /><div className="center-action"><Link className="button button-dark" to="/student/opportunities">Explore opportunities <ArrowRight size={15} /></Link></div></section>}
  </>;
}

export function AssessmentsPage() {
  const { data, error, loading, refresh } = useLoad('/assessments');
  if (loading) return <Loading label="Loading mock assessments" />;
  const assessments = Array.isArray(data) ? data : [];
  return <>
    <PageHeading eyebrow="PRACTICE & PREPARE" title="Mock assessments" description="Build confidence across Aptitude, Verbal Ability, and Technical topics. Each round unlocks only after you pass the previous one." />
    {error && <ErrorNotice error={error} onRetry={refresh} />}
    {!error && data != null && !Array.isArray(data) && <ErrorNotice error={new Error('The assessment service returned an unexpected response. Please retry.')} onRetry={refresh} />}
    {assessments.length > 0 && <div className="assessment-instructions"><strong>Before you start</strong><span>Questions and answer choices are randomized for each attempt. Your timer starts when a round opens, answers are scored on submission, and the next round remains locked until you pass.</span></div>}
    {assessments.length ? <div className="assessment-list">{assessments.map((assessment, assessmentIndex) => {
      const rounds = Array.isArray(assessment.rounds) ? assessment.rounds : [];
      return <article className="assessment-card" key={assessment._id || `${assessment.title}-${assessmentIndex}`}>
        <div className="assessment-card-head"><div><div className="eyebrow">{assessment.difficulty || 'Mixed'} · {assessment.retakeLimit ?? 0} attempts per round</div><h2>{assessment.title || 'Mock assessment'}</h2><p>{assessment.description || 'Complete each round in order. Pass the current round to unlock the next.'}</p></div><span className={`access-indicator ${assessment.accessible ? 'is-open' : ''}`}>{assessment.accessible ? 'Available' : 'Profile match needed'}</span></div>
        {rounds.length === 3 ? <div className="round-track">{rounds.map((round, index) => {
          const label = { aptitude: 'Aptitude', verbal: 'Verbal Ability', technical: 'Technical' }[round.key] || round.title || `Round ${index + 1}`;
          const canStart = Boolean(assessment.accessible && round.unlocked && !round.passed && round.attemptsRemaining > 0);
          const roundPath = `/student/assessments/${assessment._id}/rounds/${round.key}`;
          return <div className={`round-step ${round.passed ? 'passed' : round.unlocked && assessment.accessible ? 'unlocked' : 'locked'}`} key={round.key || index}>
            <div className="round-step-top"><span className="round-number">{round.passed ? <CheckCircle2 size={18} /> : `0${index + 1}`}</span><span className="status-mini">{round.passed ? 'Passed' : !assessment.accessible ? 'Unavailable' : !round.unlocked ? 'Locked' : round.attemptsRemaining > 0 ? `${round.attemptsRemaining} tries left` : 'No attempts left'}</span></div>
            <h3>{label}</h3><span>{round.questionCount} questions · {round.durationMinutes} min</span><span>Pass mark {round.passingPercentage}%</span>
            {round.bestPercentage != null && <span className="round-score">Best score {round.bestPercentage}%</span>}
            {canStart && (round.inProgressAttemptId ? <Link className="button button-line button-small" to={roundPath}>Resume assessment <ArrowRight size={14} /></Link> : <Link className="button button-dark button-small" to={roundPath}>Start assessment <ArrowRight size={14} /></Link>)}
          </div>;
        })}</div> : <div className="assessment-round-error">This assessment does not have all three required rounds configured. Please contact the placement office.</div>}
      </article>;
    })}</div> : !error && data != null && Array.isArray(data) && <EmptyState title="No assessments available" message="There are no active mock assessments right now. Check back after the placement office publishes one." />}
  </>;
}

export function AssessmentAttemptPage() {
  const { id, roundKey } = useParams(); const navigate = useNavigate();
  const [attempt, setAttempt] = useState(null); const [remaining, setRemaining] = useState(0); const [loading, setLoading] = useState(true); const [error, setError] = useState(null); const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    api.post(`/assessments/${id}/rounds/${roundKey}/start`).then(({ data }) => { if (active) { setAttempt(data); setRemaining(data.remainingSeconds); } }).catch((issue) => { if (active) setError(issue); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, roundKey]);
  useEffect(() => {
    if (!attempt || attempt.status !== 'in_progress') return undefined;
    const timer = window.setInterval(() => setRemaining((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [attempt]);
  useEffect(() => { if (remaining === 0 && attempt?.status === 'in_progress') submit(); }, [remaining, attempt]);
  if (loading) return <Loading label="Opening assessment" />;
  if (error) return <><PageHeading eyebrow="ASSESSMENT" title="This round is unavailable." /><ErrorNotice error={error} /><Link to="/student/assessments" className="button button-line">Back to assessments</Link></>;
  if (!attempt) return null;
  async function selectAnswer(questionId, selectedIndex) {
    const answers = [...(attempt.answers || []).filter((answer) => String(answer.questionId) !== String(questionId)), { questionId, selectedIndex }];
    setAttempt({ ...attempt, answers });
    try { const { data } = await api.put(`/assessments/attempts/${attempt.id}/answers`, { answers }); setAttempt(data); setRemaining(data.remainingSeconds); }
    catch (issue) { setError(issue); }
  }
  async function submit() {
    if (busy || attempt.status !== 'in_progress') return;
    setBusy(true);
    try { await api.post(`/assessments/attempts/${attempt.id}/submit`, { answers: attempt.answers || [] }); navigate(`/student/results/${attempt.id}`, { replace: true }); }
    catch (issue) { setError(issue); setBusy(false); }
  }
  const minutes = String(Math.floor(remaining / 60)).padStart(2, '0'); const seconds = String(remaining % 60).padStart(2, '0');
  return <><div className="exam-topline"><Link to="/student/assessments">← Assessments</Link><span className={`exam-timer ${remaining < 60 ? 'timer-warning' : ''}`}><Clock3 size={17} /> {minutes}:{seconds}</span></div><PageHeading eyebrow={`${roundKey.toUpperCase()} ROUND`} title="Stay focused. Your time is running." description={`${attempt.totalQuestions} questions · answers are saved as you go.`} />{error && <ErrorNotice error={error} />}<div className="exam-question-list">{attempt.questions.map((question, index) => { const selected = attempt.answers?.find((answer) => String(answer.questionId) === String(question.questionId))?.selectedIndex; return <section className="question-card" key={question.questionId}><div className="question-index">QUESTION {String(index + 1).padStart(2, '0')} <span>{question.marks} pt</span></div><h2>{question.text}</h2><div className="answer-options">{question.options.map((option, optionIndex) => <button type="button" key={optionIndex} className={`answer-option${selected === optionIndex ? ' chosen' : ''}`} onClick={() => selectAnswer(question.questionId, optionIndex)}><span className="option-letter">{String.fromCharCode(65 + optionIndex)}</span><span>{option}</span>{selected === optionIndex && <Check size={17} />}</button>)}</div></section>; })}</div><div className="exam-submit"><span>{attempt.answers?.filter((answer) => answer.selectedIndex != null).length || 0} of {attempt.totalQuestions} answered</span><button type="button" className="button button-dark" onClick={submit} disabled={busy}>{busy ? 'Submitting…' : 'Submit round'} <ArrowRight size={16} /></button></div></>;
}

export function ResultsPage() {
  const { id } = useParams();
  const { data, error, loading } = useLoad(id ? `/assessments/results/${id}` : '/assessments/results');
  if (loading) return <Loading label="Loading assessment results" />;
  if (id && data) return <><PageHeading eyebrow="ROUND REVIEW" title={data.assessment?.title || 'Assessment result'} description={`${data.round} round · ${prettyDate(data.submittedAt)}`} actions={<span className={`result-grade ${data.passed ? 'grade-pass' : 'grade-retry'}`}>{data.passed ? 'PASSED' : 'NOT PASSED'} · {data.percentage}%</span>} /><ErrorNotice error={error} /><div className="stats-grid result-stats"><StatTile label="Correct" value={data.correctCount} tone="green" /><StatTile label="Incorrect" value={data.incorrectCount} tone="coral" /><StatTile label="Unanswered" value={data.unansweredCount} tone="gold" /><StatTile label="Score" value={`${data.marksObtained}/${data.totalMarks}`} tone="sage" /></div>{data.suggestions?.map((suggestion) => <div className="notice notice-info" key={suggestion}>{suggestion}</div>)}<div className="review-list">{data.review?.map((question, index) => <article className="review-item" key={question.questionId}><div className="question-index">QUESTION {index + 1} · {question.topic}</div><h3>{question.text}</h3><div className="review-answer"><span>Your answer</span><strong className={question.isCorrect ? 'answer-correct' : 'answer-incorrect'}>{question.selectedIndex == null ? 'Not answered' : question.options[question.selectedIndex]}</strong></div><div className="review-answer"><span>Correct answer</span><strong>{question.options[question.correctIndex]}</strong></div>{question.explanation && <p>{question.explanation}</p>}</article>)}</div><Link className="button button-line" to="/student/assessments">Back to assessments</Link></>;
  return <><PageHeading eyebrow="ASSESSMENT HISTORY" title="Results and review." description="Review your scores and use explanations to prepare for the next round." /><ErrorNotice error={error} />{data?.length ? <div className="section-panel table-wrap"><table><thead><tr><th>Assessment</th><th>Round</th><th>Submitted</th><th>Score</th><th>Outcome</th><th /></tr></thead><tbody>{data.map((item) => <tr key={item.id}><td><strong>{item.assessmentTitle}</strong></td><td>{item.round}</td><td>{prettyDate(item.submittedAt)}</td><td>{item.percentage}%</td><td><span className={`status-pill ${item.passed ? 'status-selected' : 'status-rejected'}`}>{item.passed ? 'Passed' : item.status === 'expired' ? 'Expired' : 'Try again'}</span></td><td><Link className="text-link" to={`/student/results/${item.id}`}>Review <ArrowRight size={14} /></Link></td></tr>)}</tbody></table></div> : <EmptyState title="No results yet" message="Completed assessment rounds will appear here." />}</>;
}

export function NotificationsPage() {
  const { data, error, loading, refresh } = useLoad('/notifications', { page: 1, limit: 50 });
  async function markRead(id) { try { await api.patch(`/notifications/${id}/read`); refresh(); } catch {} }
  async function markAll() { try { await api.patch('/notifications/read-all'); refresh(); } catch {} }
  if (loading) return <Loading label="Loading notifications" />;
  return <><PageHeading eyebrow="UPDATES" title="Notifications" description={`${data?.unreadCount ?? 0} unread updates in your workspace.`} actions={<button className="button button-line" onClick={markAll}>Mark all read</button>} /><ErrorNotice error={error} />{data?.items?.length ? <div className="notification-list">{data.items.map((item) => <article className={`notification-item${item.isRead ? '' : ' unread'}`} key={item._id}><span className="notification-icon"><Bell size={17} /></span><div className="row-main"><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString()}</small></div>{!item.isRead && <button className="text-button" onClick={() => markRead(item._id)}>Mark read</button>}</article>)}</div> : <EmptyState title="You’re all caught up" message="Application updates and opportunity deadlines will appear here." />}</>;
}

export function PreferencesPage() {
  const { user, setUser } = useAuth(); const [prefs, setPrefs] = useState(user?.notificationPrefs || {}); const [notice, setNotice] = useState(''); const [error, setError] = useState(null); const [busy, setBusy] = useState(false);
  const labels = { emailOpportunities: 'New opportunity alerts', emailReminders: 'Deadline reminders', emailApplications: 'Application status updates', emailAssessments: 'Assessment announcements and results' };
  async function save(event) { event.preventDefault(); setBusy(true); setError(null); setNotice(''); try { const { data } = await api.patch('/auth/preferences', prefs); setUser(data); setNotice('Notification preferences saved.'); } catch (issue) { setError(issue); } finally { setBusy(false); } }
  return <><PageHeading eyebrow="ACCOUNT SETTINGS" title="Choose what reaches your inbox." description="In-app notifications remain available regardless of these email preferences." />{notice && <SuccessNotice>{notice}</SuccessNotice>}<ErrorNotice error={error} /><form className="section-panel preferences-panel" onSubmit={save}><div className="panel-heading"><div><div className="eyebrow">EMAIL NOTIFICATIONS</div><h2>Messages from Career Bridge</h2></div><button className="button button-dark" disabled={busy}>{busy ? 'Saving…' : 'Save preferences'}</button></div>{Object.entries(labels).map(([key, label]) => <label className="toggle-row" key={key}><span><strong>{label}</strong><small>Receive email when this activity happens.</small></span><input type="checkbox" checked={prefs[key] !== false} onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })} /></label>)}</form></>;
}

export function MockInterviewPage() {
  const { data, error, loading, refresh } = useLoad('/interviews');
  const [category, setCategory] = useState('all');
  const [actionError, setActionError] = useState(null);
  const [pendingId, setPendingId] = useState(null);
  const categories = [
    ['hr', 'HR'],
    ['technical', 'Technical'],
    ['project', 'Project'],
    ['fresher', 'Fresher'],
  ];
  const items = (data?.items || []).filter((item) => category === 'all' || item.category === category);

  async function toggleCompleted(item) {
    setPendingId(item._id);
    setActionError(null);
    try {
      await api.patch(`/interviews/${item._id}/progress`, { completed: !item.completed });
      refresh();
    } catch (issue) {
      setActionError(issue);
    } finally {
      setPendingId(null);
    }
  }

  if (loading) return <Loading label="Loading interview practice" />;
  return <>
    <PageHeading eyebrow="INTERVIEW PRACTICE" title="Mock interview" description="Practice common fresher, HR, technical, and project questions at your own pace." />
    <ErrorNotice error={error || actionError} />
    <div className="stats-grid interview-progress-summary">
      <StatTile label="Completed" value={data?.completedCount ?? 0} note="Questions practiced" />
      <StatTile label="Question library" value={data?.total ?? 0} note="Across four categories" tone="coral" />
    </div>
    <div className="filter-bar interview-filters">
      <select aria-label="Filter interview category" value={category} onChange={(event) => setCategory(event.target.value)}>
        <option value="all">All categories</option>
        {categories.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
      <span className="result-count">{items.length} questions</span>
    </div>
    {items.length ? <div className="interview-question-list">{items.map((item, index) => <article className={`interview-question${item.completed ? ' is-complete' : ''}`} key={item._id}>
      <div className="interview-question-top"><span className="type-label">{item.category}</span><span>Question {index + 1}</span></div>
      <h2>{item.question}</h2>
      <details><summary>Suggested answer points and tips</summary><div className="interview-guidance"><div><strong>Answer points</strong><ul>{item.answerPoints.map((point) => <li key={point}>{point}</li>)}</ul></div><div><strong>Practice tips</strong><ul>{item.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul></div></div></details>
      <button type="button" className={`button ${item.completed ? 'button-line' : 'button-dark'} button-small`} disabled={pendingId === item._id} onClick={() => toggleCompleted(item)}>{item.completed ? 'Mark for practice' : 'Mark completed'}</button>
    </article>)}</div> : <EmptyState title="No interview questions available" message="The interview library has not been seeded yet." />}
  </>;
}