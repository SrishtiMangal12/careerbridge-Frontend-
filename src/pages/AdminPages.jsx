import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Download, Plus, Search, Trash2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api/client.js';
import { downloadCsv } from '../api/client.js';
import { EmptyState, ErrorNotice, Field, Loading, PageHeading, StatTile, SuccessNotice } from '../components/Ui.jsx';

const chartColors = ['#19745d', '#dd785c', '#d2a447', '#73998d', '#395d57'];
const statusValues = ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected'];

function useLoad(url, params) {
  const [state, setState] = useState({ data: null, error: null, loading: true }); const [version, setVersion] = useState(0);
  useEffect(() => { let active = true; setState((old) => ({ ...old, loading: true, error: null })); api.get(url, { params }).then(({ data }) => { if (active) setState({ data, error: null, loading: false }); }).catch((error) => { if (active) setState({ data: null, error, loading: false }); }); return () => { active = false; }; }, [url, JSON.stringify(params || {}), version]);
  return { ...state, refresh: () => setVersion((value) => value + 1) };
}

function dateLabel(date) { return date ? new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Ã¢â‚¬â€'; }

export function AdminDashboard() {
  const { data, error, loading } = useLoad('/analytics/dashboard');
  if (loading) return <Loading label="Loading placement overview" />;
  return <><PageHeading eyebrow="PLACEMENT OFFICE" title="Placement overview" description="Live activity across students, opportunities, and applications." actions={<Link className="button button-line" to="/admin/analytics">Open analytics <ArrowRight size={15} /></Link>} /><ErrorNotice error={error} />{data && <>
    <div className="stats-grid"><StatTile label="Active students" value={data.totals.students} tone="green" /><StatTile label="Placed students" value={`${data.totals.placed} Ã‚Â· ${data.totals.placementPercentage}%`} tone="coral" /><StatTile label="Open opportunities" value={data.totals.activeOpportunities} tone="gold" /><StatTile label="Applications" value={data.totals.applications} tone="sage" /></div>
    <div className="dashboard-grid admin-chart-grid"><section className="section-panel chart-panel"><div className="panel-heading"><div><div className="eyebrow">BY BRANCH</div><h2>Placement progress</h2></div></div>{data.branchWise?.length ? <div className="chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.branchWise} margin={{ left: -20, right: 12, top: 10, bottom: 4 }}><CartesianGrid vertical={false} stroke="#e9eee9" /><XAxis dataKey="branch" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="placed" fill="#19745d" radius={[4, 4, 0, 0]} /><Bar dataKey="students" fill="#dce7df" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div> : <EmptyState title="No branch data yet" message="Student profiles will populate this chart." />}</section>
      <section className="section-panel chart-panel"><div className="panel-heading"><div><div className="eyebrow">APPLICATION PIPELINE</div><h2>Current statuses</h2></div></div>{data.statusDistribution?.length ? <div className="chart-area chart-donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.statusDistribution} dataKey="count" nameKey="status" innerRadius={62} outerRadius={94} paddingAngle={3}>{data.statusDistribution.map((item, index) => <Cell key={item.status} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div> : <EmptyState title="No pipeline data yet" message="Applications appear as students apply." />}{data.statusDistribution?.length > 0 && <div className="chart-legend">{data.statusDistribution.map((item, index) => <span key={item.status}><i style={{ background: chartColors[index % chartColors.length] }} />{item.status} <b>{item.count}</b></span>)}</div>}</section></div>
    <section className="section-panel section-spaced"><div className="panel-heading"><div><div className="eyebrow">LATEST ACTIVITY</div><h2>Recent applications</h2></div><Link className="text-link" to="/admin/applications">Manage applications <ArrowRight size={15} /></Link></div>{data.recentApplications?.length ? <div className="compact-list">{data.recentApplications.map((item) => <div className="compact-row" key={item._id}><span className="avatar avatar-small">{item.student?.name?.slice(0, 1)}</span><span className="row-main"><strong>{item.student?.name}</strong><small>{item.opportunity?.title} Ã‚Â· {item.opportunity?.company?.name}</small></span><span className={`status-pill status-${item.status.toLowerCase()}`}>{item.status}</span></div>)}</div> : <EmptyState title="No applications yet" message="Applications will be listed here as students submit them." />}</section>
  </>}
  </>;
}

export function StudentsPage() {
  const [search, setSearch] = useState(''); const { data, error, loading, refresh } = useLoad('/analytics/students', { q: search || undefined, page: 1, limit: 50 }); const [actionError, setActionError] = useState(null);
  async function toggle(student) { setActionError(null); try { await api.patch(`/analytics/students/${student.id}/active`, { isActive: !student.isActive }); refresh(); } catch (issue) { setActionError(issue); } }
  if (loading) return <Loading label="Loading student records" />;
  return <><PageHeading eyebrow="STUDENT DIRECTORY" title="Student management" description="Review profile completion and manage student account access." actions={<button className="button button-line" onClick={() => downloadCsv('/analytics/students/export.csv', 'students.csv')}><Download size={16} /> Export CSV</button>} /><ErrorNotice error={error || actionError} /><div className="filter-bar"><label className="search-field"><Search size={17} /><input placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} /></label><span className="result-count">{data?.total ?? 0} students</span></div>{data?.items?.length ? <div className="section-panel table-wrap"><table><thead><tr><th>Student</th><th>Course / branch</th><th>Graduation</th><th>Profile</th><th>Account</th><th /></tr></thead><tbody>{data.items.map((student) => <tr key={student.id}><td><Link className="student-cell" to={`/admin/students/${student.id}`}><span className="avatar avatar-small">{student.name?.slice(0, 1)}</span><span><strong>{student.name}</strong><small>{student.email}</small></span></Link></td><td>{student.course || 'Ã¢â‚¬â€'} / {student.branch || 'Ã¢â‚¬â€'}</td><td>{student.graduationYear || 'Ã¢â‚¬â€'}</td><td><span className="completion-cell">{student.completion}%</span></td><td><span className={`status-pill ${student.isActive ? 'status-selected' : 'status-rejected'}`}>{student.isActive ? 'Active' : 'Disabled'}</span></td><td><button className="text-button" onClick={() => toggle(student)}>{student.isActive ? 'Disable' : 'Enable'}</button></td></tr>)}</tbody></table></div> : <EmptyState title="No matching students" message="Adjust your search or wait for students to register." />}</>;
}

export function StudentDetailPage() {
  const { id } = useParams(); const { data, error, loading } = useLoad(`/analytics/students/${id}`);
  if (loading) return <Loading label="Loading student record" />;
  return <><PageHeading eyebrow="STUDENT RECORD" title={data?.name || 'Student details'} description={data?.email} /><ErrorNotice error={error} />{data && <><div className="stats-grid"><StatTile label="Profile completion" value={`${data.completion?.percentage ?? 0}%`} /><StatTile label="Applications" value={data.applications?.length ?? 0} tone="coral" /><StatTile label="Active backlogs" value={data.profile?.activeBacklogs ?? 'Ã¢â‚¬â€'} tone="gold" /><StatTile label="Graduation year" value={data.profile?.graduationYear ?? 'Ã¢â‚¬â€'} tone="sage" /></div><section className="section-panel section-spaced"><div className="panel-heading"><div><div className="eyebrow">PROFILE</div><h2>{data.profile?.college || 'Academic profile'}</h2></div></div><div className="detail-grid">{[['Course', data.profile?.course], ['Branch', data.profile?.branch], ['Enrollment', data.profile?.enrollmentNumber], ['Semester', data.profile?.semester], ['Skills', data.profile?.technicalSkills?.join(', ')]].map(([label, value]) => <div className="detail-cell" key={label}><span>{label}</span><strong>{value || 'Ã¢â‚¬â€'}</strong></div>)}</div></section><section className="section-panel section-spaced"><div className="panel-heading"><div><div className="eyebrow">APPLICATIONS</div><h2>Student application history</h2></div></div>{data.applications?.length ? <div className="compact-list">{data.applications.map((app) => <div className="compact-row" key={app._id}><span className="row-main"><strong>{app.opportunity?.title}</strong><small>{app.opportunity?.company?.name} Ã‚Â· {dateLabel(app.createdAt)}</small></span><span className={`status-pill status-${app.status.toLowerCase()}`}>{app.status}</span></div>)}</div> : <EmptyState title="No applications" message="This student has not submitted an application yet." />}</section></>}</>;
}

function LegacyCompaniesPage() {
  const { data, error, loading, refresh } = useLoad('/companies', { page: 1, limit: 100 }); const [form, setForm] = useState({ name: '', industry: '', website: '', location: '', description: '', contactName: '', contactEmail: '', contactPhone: '' }); const [editing, setEditing] = useState(null); const [actionError, setActionError] = useState(null); const [notice, setNotice] = useState('');
  function reset() { setForm({ name: '', industry: '', website: '', location: '', description: '', contactName: '', contactEmail: '', contactPhone: '' }); setEditing(null); }
  async function save(event) { event.preventDefault(); setActionError(null); setNotice(''); try { if (editing) await api.patch(`/companies/${editing}`, form); else await api.post('/companies', form); setNotice(editing ? 'Company updated.' : 'Company created.'); reset(); refresh(); } catch (issue) { setActionError(issue); } }
  async function remove(company) { if (!window.confirm(`Delete ${company.name}?`)) return; setActionError(null); try { await api.delete(`/companies/${company._id}`); refresh(); } catch (issue) { setActionError(issue); } }
  if (loading) return <Loading label="Loading companies" />;
  return <><PageHeading eyebrow="EMPLOYER DIRECTORY" title="Company management" description="Maintain employer details used across published opportunities." /><ErrorNotice error={error || actionError} />{notice && <SuccessNotice>{notice}</SuccessNotice>}<form className="section-panel form-panel" onSubmit={save}><div className="panel-heading"><div><div className="eyebrow">{editing ? 'EDIT EMPLOYER' : 'ADD EMPLOYER'}</div><h2>{editing ? 'Company details' : 'Register a company'}</h2></div><div className="button-row">{editing && <button type="button" className="button button-line" onClick={reset}>Cancel edit</button>}<button className="button button-dark">{editing ? 'Save changes' : 'Add company'}</button></div></div><div className="form-grid"><Field label="Company name"><input required maxLength="120" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field><Field label="Industry"><input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} /></Field><Field label="Website"><input type="url" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} /></Field><Field label="Location"><input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field><Field label="Contact name"><input value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} /></Field><Field label="Contact email"><input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /></Field></div></form><section className="section-panel section-spaced"><div className="panel-heading"><div><div className="eyebrow">EMPLOYERS</div><h2>{data?.total ?? 0} companies</h2></div></div>{data?.items?.length ? <div className="compact-list">{data.items.map((company) => <div className="compact-row" key={company._id}><span className="company-avatar">{company.name?.slice(0, 1)}</span><span className="row-main"><strong>{company.name}</strong><small>{company.industry || 'Industry not set'} Ã‚Â· {company.location || 'Location not set'}</small></span><button className="text-button" onClick={() => { setEditing(company._id); setForm({ ...form, ...company }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button><button className="icon-button danger-icon" title="Delete company" onClick={() => remove(company)}><Trash2 size={16} /></button></div>)}</div> : <EmptyState title="No companies added" message="Create an employer record before publishing an opportunity." />}</section></>;
}

const blankOpportunity = { company: '', title: '', description: '', type: 'placement', location: '', workMode: 'onsite', packageCTC: '', stipend: '', requiredSkills: '', eligibleCourses: '', eligibleBranches: '', graduationYears: '', maxActiveBacklogs: '', deadline: '', vacancies: 1, selectionProcess: '', additionalCriteria: '', status: 'draft' };

export function AdminOpportunitiesPage() {
  const { data, error, loading, refresh } = useLoad('/opportunities/admin', { page: 1, limit: 100 }); const [companies, setCompanies] = useState([]); const [companiesLoading, setCompaniesLoading] = useState(true); const [companiesError, setCompaniesError] = useState(null); const [companiesVersion, setCompaniesVersion] = useState(0); const [form, setForm] = useState(blankOpportunity); const [editing, setEditing] = useState(null); const [actionError, setActionError] = useState(null); const [notice, setNotice] = useState('');
  useEffect(() => {
    let active = true;
    async function loadCompanies() {
      setCompaniesLoading(true);
      setCompaniesError(null);
      try {
        const { data: firstPage } = await api.get('/companies', { params: { page: 1, limit: 100 } });
        const pageCount = Number(firstPage.pages || 1);
        const remainingPages = Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) => index + 2);
        const otherPages = await Promise.all(remainingPages.map((page) =>
          api.get('/companies', { params: { page, limit: 100 } }).then(({ data: result }) => result.items || [])
        ));
        if (active) setCompanies([...(firstPage.items || []), ...otherPages.flat()]);
      } catch (issue) {
        if (active) setCompaniesError(issue);
      } finally {
        if (active) setCompaniesLoading(false);
      }
    }
    loadCompanies();
    return () => { active = false; };
  }, [companiesVersion]);
  function normalizeForm() { return { ...form, requiredSkills: form.requiredSkills.split(',').map((x) => x.trim()).filter(Boolean), eligibleCourses: form.eligibleCourses.split(',').map((x) => x.trim()).filter(Boolean), eligibleBranches: form.eligibleBranches.split(',').map((x) => x.trim()).filter(Boolean), graduationYears: form.graduationYears.split(',').map((x) => Number(x.trim())).filter(Number.isFinite), packageCTC: form.packageCTC === '' ? undefined : Number(form.packageCTC), stipend: form.stipend === '' ? undefined : Number(form.stipend), maxActiveBacklogs: form.maxActiveBacklogs === '' ? null : Number(form.maxActiveBacklogs), deadline: new Date(form.deadline).toISOString(), vacancies: Number(form.vacancies) }; }
  async function save(event) { event.preventDefault(); setActionError(null); setNotice(''); try { const payload = normalizeForm(); if (editing) await api.patch(`/opportunities/${editing}`, payload); else await api.post('/opportunities', payload); setNotice(editing ? 'Opportunity updated.' : 'Opportunity created.'); setForm(blankOpportunity); setEditing(null); refresh(); } catch (issue) { setActionError(issue); } }
  async function changeStatus(id, status) { try { await api.patch(`/opportunities/${id}/status`, { status }); refresh(); } catch (issue) { setActionError(issue); } }
  async function remove(item) { if (!window.confirm(`Delete ${item.title}?`)) return; try { await api.delete(`/opportunities/${item._id}`); refresh(); } catch (issue) { setActionError(issue); } }
  if (loading) return <Loading label="Loading opportunities" />;
  return <><PageHeading eyebrow="ROLE MANAGEMENT" title="Publish opportunities." description="Create employer roles, define eligibility, and manage each listingÃ¢â‚¬â„¢s publication status." /><ErrorNotice error={error || actionError} />{notice && <SuccessNotice>{notice}</SuccessNotice>}<form className="section-panel form-panel" onSubmit={save}><div className="panel-heading"><div><div className="eyebrow">{editing ? 'EDIT ROLE' : 'NEW ROLE'}</div><h2>{editing ? 'Opportunity details' : 'Create opportunity'}</h2></div><div className="button-row">{editing && <button type="button" className="button button-line" onClick={() => { setEditing(null); setForm(blankOpportunity); }}>Cancel</button>}<button className="button button-dark" disabled={companiesLoading || Boolean(companiesError) || !companies.length}>{editing ? 'Save changes' : 'Create role'}</button></div></div><div className="form-grid"><Field label="Company"><select required disabled={companiesLoading || Boolean(companiesError) || !companies.length} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })}><option value="">{companiesLoading ? 'Loading companiesÃ¢â‚¬Â¦' : companiesError ? 'Could not load companies' : companies.length ? 'Select a company' : 'No companies available'}</option>{companies.map((company) => <option key={company._id} value={company._id}>{company.name}</option>)}</select>{companiesError && <ErrorNotice error={companiesError} onRetry={() => setCompaniesVersion((version) => version + 1)} />}{!companiesLoading && !companiesError && !companies.length && <p className="muted-copy">Add a company in <Link to="/admin/companies">Company management</Link> before creating an opportunity.</p>}</Field><Field label="Role title"><input required maxLength="140" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field><Field label="Type"><select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="placement">Placement</option><option value="internship">Internship</option></select></Field><Field label="Work mode"><select value={form.workMode} onChange={(e) => setForm({ ...form, workMode: e.target.value })}><option value="onsite">On-site</option><option value="remote">Remote</option><option value="hybrid">Hybrid</option></select></Field><Field label="Location"><input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field><Field label="Deadline"><input type="datetime-local" required value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></Field><Field label="Annual CTC"><input type="number" min="0" value={form.packageCTC} onChange={(e) => setForm({ ...form, packageCTC: e.target.value })} /></Field><Field label="Monthly stipend"><input type="number" min="0" value={form.stipend} onChange={(e) => setForm({ ...form, stipend: e.target.value })} /></Field><Field label="Required skills (comma separated)" className="span-2"><input value={form.requiredSkills} onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })} /></Field><Field label="Eligible courses (blank = all)" className="span-2"><input value={form.eligibleCourses} onChange={(e) => setForm({ ...form, eligibleCourses: e.target.value })} /></Field><Field label="Eligible branches (blank = all)" className="span-2"><input value={form.eligibleBranches} onChange={(e) => setForm({ ...form, eligibleBranches: e.target.value })} /></Field><Field label="Graduation years (comma separated)" className="span-2"><input value={form.graduationYears} onChange={(e) => setForm({ ...form, graduationYears: e.target.value })} placeholder="2026, 2027" /></Field><Field label="Maximum active backlogs"><input type="number" min="0" value={form.maxActiveBacklogs} onChange={(e) => setForm({ ...form, maxActiveBacklogs: e.target.value })} /></Field><Field label="Vacancies"><input type="number" min="1" value={form.vacancies} onChange={(e) => setForm({ ...form, vacancies: e.target.value })} /></Field><Field label="Description" className="span-2"><textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field><Field label="Selection process" className="span-2"><textarea rows="2" value={form.selectionProcess} onChange={(e) => setForm({ ...form, selectionProcess: e.target.value })} /></Field><Field label="Status"><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="draft">Draft</option><option value="published">Published</option><option value="closed">Closed</option></select></Field></div></form><section className="section-panel section-spaced"><div className="panel-heading"><div><div className="eyebrow">ALL LISTINGS</div><h2>{data?.total ?? 0} opportunities</h2></div></div>{data?.items?.length ? <div className="compact-list">{data.items.map((item) => <div className="compact-row" key={item._id}><span className="row-main"><strong>{item.title}</strong><small>{item.company?.name} Ã‚Â· closes {dateLabel(item.deadline)}</small></span><select className="inline-select" value={item.status} onChange={(e) => changeStatus(item._id, e.target.value)}><option value="draft">Draft</option><option value="published">Published</option><option value="closed">Closed</option></select><button className="text-button" onClick={() => { setEditing(item._id); setForm({ ...blankOpportunity, ...item, company: item.company?._id, deadline: item.deadline ? new Date(item.deadline).toISOString().slice(0, 16) : '', requiredSkills: item.requiredSkills?.join(', ') || '', eligibleCourses: item.eligibleCourses?.join(', ') || '', eligibleBranches: item.eligibleBranches?.join(', ') || '', graduationYears: item.graduationYears?.join(', ') || '', packageCTC: item.packageCTC ?? '', stipend: item.stipend ?? '', maxActiveBacklogs: item.maxActiveBacklogs ?? '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button><button className="icon-button danger-icon" title="Delete opportunity" onClick={() => remove(item)}><Trash2 size={16} /></button></div>)}</div> : <EmptyState title="No opportunities created" message="Add a company and create your first listing above." />}</section></>;
}

export function AdminApplicationsPage() {
  const [status, setStatus] = useState(''); const [selected, setSelected] = useState([]); const { data, error, loading, refresh } = useLoad('/applications/admin', { page: 1, limit: 100, status: status || undefined }); const [actionError, setActionError] = useState(null);
  async function update(item, nextStatus) { try { await api.patch(`/applications/admin/${item._id}/status`, { status: nextStatus, remarks: '' }); refresh(); } catch (issue) { setActionError(issue); } }
  async function shortlist() { try { await api.post('/applications/admin/bulk-shortlist', { ids: selected }); setSelected([]); refresh(); } catch (issue) { setActionError(issue); } }
  if (loading) return <Loading label="Loading applications" />;
  return <><PageHeading eyebrow="APPLICATION PIPELINE" title="Application management" description="Review submissions and move candidates through the placement process." actions={<button className="button button-line" onClick={() => downloadCsv(`/applications/admin/export.csv${status ? `?status=${status}` : ''}`, 'applications.csv')}><Download size={16} /> Export CSV</button>} /><ErrorNotice error={error || actionError} /><div className="filter-bar"><select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{statusValues.map((value) => <option key={value}>{value}</option>)}</select><span className="result-count">{data?.total ?? 0} applications</span>{selected.length > 0 && <button className="button button-dark button-small" onClick={shortlist}>Shortlist selected ({selected.length})</button>}</div>{data?.items?.length ? <div className="section-panel table-wrap"><table><thead><tr><th><input type="checkbox" aria-label="Select all applications" checked={data.items.length > 0 && selected.length === data.items.length} onChange={(e) => setSelected(e.target.checked ? data.items.map((item) => item._id) : [])} /></th><th>Student</th><th>Opportunity</th><th>Applied</th><th>Match</th><th>Status</th></tr></thead><tbody>{data.items.map((item) => <tr key={item._id}><td><input type="checkbox" aria-label={`Select ${item.student?.name}`} checked={selected.includes(item._id)} onChange={(e) => setSelected(e.target.checked ? [...selected, item._id] : selected.filter((id) => id !== item._id))} /></td><td><strong>{item.student?.name}</strong><small>{item.student?.email}</small></td><td><strong>{item.opportunity?.title}</strong><small>{item.opportunity?.company?.name}</small></td><td>{dateLabel(item.createdAt)}</td><td>{item.skillMatch?.percentage ?? 0}%</td><td><select className="inline-select" value={item.status} onChange={(e) => update(item, e.target.value)}>{statusValues.map((value) => <option key={value}>{value}</option>)}</select></td></tr>)}</tbody></table></div> : <EmptyState title="No applications found" message="Submitted applications will appear here." />}</>;
}

const blankQuestion = { text: '', options: ['', '', '', ''], correctIndex: 0, explanation: '', category: 'aptitude', topic: '', difficulty: 'medium', marks: 1, isActive: true };

export function QuestionBankPage() {
  const [category, setCategory] = useState('');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [page, setPage] = useState(1);
  const query = { page, limit: 50, category: category || undefined, topic: topic || undefined, difficulty: difficulty || undefined };
  const { data, error, loading, refresh } = useLoad('/assessments/admin/questions', query);
  const { data: facets } = useLoad('/assessments/admin/questions/facets');
  const [form, setForm] = useState(blankQuestion);
  const [editing, setEditing] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [notice, setNotice] = useState('');
  const totals = Object.fromEntries((facets?.counts || []).map((item) => [item._id, item]));

  function updateFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  async function save(event) {
    event.preventDefault();
    setActionError(null);
    try {
      if (editing) await api.patch(`/assessments/admin/questions/${editing}`, form);
      else await api.post('/assessments/admin/questions', form);
      setNotice(editing ? 'Question updated.' : 'Question added.');
      setForm(blankQuestion);
      setEditing(null);
      refresh();
    } catch (issue) {
      setActionError(issue);
    }
  }

  async function remove(item) {
    if (!window.confirm('Delete this question from the bank?')) return;
    try {
      await api.delete(`/assessments/admin/questions/${item._id}`);
      refresh();
    } catch (issue) {
      setActionError(issue);
    }
  }

  if (loading) return <Loading label="Loading question bank" />;
  return <>
    <PageHeading eyebrow="ASSESSMENT CONTENT" title="Question bank" description="Maintain reviewed questions for aptitude, verbal, and technical rounds." />
    <ErrorNotice error={error || actionError} />
    {notice && <SuccessNotice>{notice}</SuccessNotice>}
    <div className="stats-grid">
      {[['Aptitude', 'aptitude'], ['Verbal', 'verbal'], ['Technical', 'technical']].map(([label, key]) => (
        <StatTile key={key} label={`${label} questions`} value={totals[key]?.count ?? 0} note={`${totals[key]?.active ?? 0} active`} />
      ))}
    </div>
    <form className="section-panel form-panel section-spaced" onSubmit={save}>
      <div className="panel-heading"><div><div className="eyebrow">{editing ? 'EDIT QUESTION' : 'ADD QUESTION'}</div><h2>Question details</h2></div><div className="button-row">{editing && <button type="button" className="button button-line" onClick={() => { setEditing(null); setForm(blankQuestion); }}>Cancel</button>}<button className="button button-dark">{editing ? 'Save question' : 'Add to bank'}</button></div></div>
      <div className="form-grid">
        <Field label="Question" className="span-2"><textarea required rows="3" value={form.text} onChange={(event) => setForm({ ...form, text: event.target.value })} /></Field>
        {form.options.map((option, index) => <Field label={`Option ${String.fromCharCode(65 + index)}`} key={index}><input required value={option} onChange={(event) => setForm({ ...form, options: form.options.map((value, optionIndex) => optionIndex === index ? event.target.value : value) })} /></Field>)}
        <Field label="Correct answer"><select value={form.correctIndex} onChange={(event) => setForm({ ...form, correctIndex: Number(event.target.value) })}>{form.options.map((option, index) => <option key={index} value={index}>{String.fromCharCode(65 + index)} Ã‚Â· {option || 'Option text'}</option>)}</select></Field>
        <Field label="Category"><select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}><option value="aptitude">Aptitude</option><option value="verbal">Verbal</option><option value="technical">Technical</option></select></Field>
        <Field label="Topic"><input required value={form.topic} onChange={(event) => setForm({ ...form, topic: event.target.value })} /></Field>
        <Field label="Difficulty">
          <select value={form.difficulty} onChange={(event) => setForm({ ...form, difficulty: event.target.value })}>
            <option value="mixed">Mixed</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </Field>
        <Field label="Marks"><input type="number" min="1" max="10" value={form.marks} onChange={(event) => setForm({ ...form, marks: Number(event.target.value) })} /></Field>
        <Field label="Explanation" className="span-2"><textarea rows="2" value={form.explanation} onChange={(event) => setForm({ ...form, explanation: event.target.value })} /></Field>
      </div>
    </form>
    <section className="section-panel section-spaced">
      <div className="panel-heading"><div><div className="eyebrow">QUESTION LIBRARY</div><h2>{data?.total ?? 0} matching questions</h2></div></div>
      <div className="filter-bar">
        <select aria-label="Filter by round" value={category} onChange={(event) => updateFilter(setCategory, event.target.value)}><option value="">All rounds</option><option value="aptitude">Aptitude</option><option value="verbal">Verbal</option><option value="technical">Technical</option></select>
        <select aria-label="Filter by topic" value={topic} onChange={(event) => updateFilter(setTopic, event.target.value)}><option value="">All topics</option>{(facets?.topics || []).map((value) => <option key={value} value={value}>{value}</option>)}</select>
        <select aria-label="Filter by difficulty" value={difficulty} onChange={(event) => updateFilter(setDifficulty, event.target.value)}><option value="">All difficulties</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select>
      </div>
      {data?.items?.length ? <div className="compact-list">{data.items.map((item) => <article className="question-bank-row" key={item._id}><div className="question-bank-meta"><span className="type-label">{item.category}</span><span>{item.topic} Ã‚Â· {item.difficulty} Ã‚Â· {item.marks} pt</span></div><strong>{item.text}</strong><div className="question-bank-actions"><span>Answer: {String.fromCharCode(65 + item.correctIndex)} Ã‚Â· {item.options[item.correctIndex]}</span><button className="text-button" onClick={() => { setEditing(item._id); setForm({ ...item }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button><button className="icon-button danger-icon" title="Delete question" onClick={() => remove(item)}><Trash2 size={16} /></button></div></article>)}</div> : <EmptyState title="No matching questions" message="Change the filters or add a question to this round." />}
      {(data?.pages || 0) > 1 && <div className="button-row section-spaced"><button type="button" className="button button-line" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><span>Page {data.page} of {data.pages}</span><button type="button" className="button button-line" disabled={page >= data.pages} onClick={() => setPage((value) => value + 1)}>Next</button></div>}
    </section>
  </>;
}

export function AssessmentAdminPage() {
  const { data, error, loading, refresh } = useLoad('/assessments/admin');
  const { data: roundDefaults, error: defaultsError, loading: defaultsLoading, refresh: refreshDefaults } = useLoad('/assessments/admin/round-defaults');
  const [editing, setEditing] = useState(null);
  const emptyForm = { title: '', description: '', targetRoles: '', targetSkills: '', difficulty: 'mixed', retakeLimit: 3, isActive: true, rounds: (Array.isArray(roundDefaults) ? roundDefaults : []).map((round) => ({ ...round })) };
  const [form, setForm] = useState({ ...emptyForm, rounds: [] });
  const [actionError, setActionError] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!editing && Array.isArray(roundDefaults) && roundDefaults.length) {
      setForm((current) => current.rounds.length ? current : {
        ...current,
        rounds: roundDefaults.map((round) => ({ ...round })),
      });
    }
  }, [roundDefaults, editing]);

  function editAssessment(item) {
    setEditing(item._id);
    setForm({
      title: item.title,
      description: item.description || '',
      targetRoles: (item.targetRoles || []).join(', '),
      targetSkills: (item.targetSkills || []).join(', '),
      difficulty: item.difficulty,
      retakeLimit: item.retakeLimit,
      isActive: item.isActive,
      rounds: item.rounds.map((round) => ({ ...round })),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function save(event) {
    event.preventDefault();
    setActionError(null);
    setNotice('');
    const payload = {
      ...form,
      targetRoles: form.targetRoles.split(',').map((value) => value.trim()).filter(Boolean),
      targetSkills: form.targetSkills.split(',').map((value) => value.trim()).filter(Boolean),
      rounds: form.rounds.map((round) => ({
        ...round,
        questionCount: Number(round.questionCount),
        durationMinutes: Number(round.durationMinutes),
        passingPercentage: Number(round.passingPercentage),
      })),
    };
    try {
      if (editing) {
        await api.patch(`/assessments/admin/${editing}`, payload);
        setNotice('Assessment updated.');
      } else {
        await api.post('/assessments/admin', payload);
        setNotice('Assessment published. Eligible students have been notified.');
      }
      setEditing(null);
      setForm(emptyForm);
      refresh();
    } catch (issue) {
      setActionError(issue);
    }
  }

  async function toggle(item) {
    setActionError(null);
    try {
      await api.patch(`/assessments/admin/${item._id}`, { isActive: !item.isActive });
      refresh();
    } catch (issue) {
      setActionError(issue);
    }
  }

  function updateRound(index, field, value) {
    setForm({
      ...form,
      rounds: form.rounds.map((round, roundIndex) => roundIndex === index
        ? { ...round, [field]: value }
        : round),
    });
  }

  if (loading) return <Loading label="Loading assessments" />;
  return <>
    <PageHeading eyebrow="ASSESSMENT PROGRAM" title="Build a three-round assessment." description="Each assessment must run aptitude, then verbal, then technical. The backend enforces sequential unlocks." />
    <ErrorNotice error={error || actionError} />
    <ErrorNotice error={defaultsError} onRetry={refreshDefaults} />
    {notice && <SuccessNotice>{notice}</SuccessNotice>}
    <form className="section-panel form-panel" onSubmit={save}>
      <div className="panel-heading">
        <div><div className="eyebrow">{editing ? 'EDIT ASSESSMENT' : 'NEW ASSESSMENT'}</div><h2>Assessment setup</h2></div>
        <div className="button-row">
          {editing && <button type="button" className="button button-line" onClick={() => { setEditing(null); setForm(emptyForm); }}>Cancel</button>}
          <button className="button button-dark" disabled={!editing && (defaultsLoading || Boolean(defaultsError) || !form.rounds.length)}><Plus size={16} /> {editing ? 'Save assessment' : 'Publish assessment'}</button>
        </div>
      </div>
      <div className="form-grid">
        <Field label="Title"><input required maxLength="140" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
        <Field label="Difficulty">
          <select value={form.difficulty} onChange={(event) => setForm({ ...form, difficulty: event.target.value })}>
            <option value="mixed">Mixed</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </Field>
        <Field label="Target roles (comma separated)"><input value={form.targetRoles} onChange={(event) => setForm({ ...form, targetRoles: event.target.value })} placeholder="All students" /></Field>
        <Field label="Target skills (comma separated)"><input value={form.targetSkills} onChange={(event) => setForm({ ...form, targetSkills: event.target.value })} /></Field>
        <Field label="Description" className="span-2"><textarea rows="2" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
        <Field label="Retake limit"><input type="number" min="1" max="10" value={form.retakeLimit} onChange={(event) => setForm({ ...form, retakeLimit: Number(event.target.value) })} /></Field>
        <Field label="Availability"><select value={String(form.isActive)} onChange={(event) => setForm({ ...form, isActive: event.target.value === 'true' })}><option value="true">Active</option><option value="false">Inactive</option></select></Field>
      </div>
      <div className="round-config-list">
        {defaultsLoading && !form.rounds.length && <Loading label="Loading round configuration" />}
        {!defaultsLoading && defaultsError && !form.rounds.length && <p className="muted-copy">Round defaults could not be loaded. Retry above to configure the required rounds.</p>}
        {form.rounds.map((round, index) => <div className="round-config" key={round.key}>
          <div className="round-config-title"><span>0{index + 1}</span><strong>{round.title}</strong><small>{round.category} category</small></div>
          <Field label="Questions"><input type="number" min="1" max="50" value={round.questionCount} onChange={(event) => updateRound(index, 'questionCount', event.target.value)} /></Field>
          <Field label="Minutes"><input type="number" min="1" max="180" value={round.durationMinutes} onChange={(event) => updateRound(index, 'durationMinutes', event.target.value)} /></Field>
          <Field label="Pass mark %"><input type="number" min="1" max="100" value={round.passingPercentage} onChange={(event) => updateRound(index, 'passingPercentage', event.target.value)} /></Field>
        </div>)}
      </div>
    </form>
    <section className="section-panel section-spaced">
      <div className="panel-heading"><div><div className="eyebrow">ASSESSMENTS</div><h2>{data?.length ?? 0} configured</h2></div></div>
      {data?.length ? <div className="compact-list">{data.map((item) => <div className="compact-row" key={item._id}>
        <span className="row-main"><strong>{item.title}</strong><small>3 rounds Ã‚Â· {item.difficulty} Ã‚Â· {item.retakeLimit} attempts each</small></span>
        <span className={`status-pill ${item.isActive ? 'status-selected' : 'status-rejected'}`}>{item.isActive ? 'Active' : 'Inactive'}</span>
        <button className="text-button" onClick={() => toggle(item)}>{item.isActive ? 'Deactivate' : 'Activate'}</button>
        <button className="text-button" onClick={() => editAssessment(item)}>Edit</button>
      </div>)}</div> : <EmptyState title="No assessments yet" message="Create a question bank first, then publish a three-round assessment." />}
    </section>
  </>;
}

export function AnalyticsPage() {
  const { data, error, loading } = useLoad('/analytics/overview');
  if (loading) return <Loading label="Calculating placement analytics" />;
  return <><PageHeading eyebrow="REPORTING" title="Placement analytics" description={data?.definition} actions={<button className="button button-line" onClick={() => downloadCsv('/analytics/placements/export.csv', 'placements.csv')}><Download size={16} /> Export placements</button>} /><ErrorNotice error={error} />{data && <><div className="stats-grid"><StatTile label="Placement rate" value={`${data.totals.placementPercentage}%`} note={`${data.totals.placed} of ${data.totals.students} active students`} /><StatTile label="Companies" value={data.totals.companies} tone="coral" /><StatTile label="Applications" value={data.totals.applications} tone="gold" /><StatTile label="Active drives" value={data.totals.activeDrives} tone="sage" /></div><div className="dashboard-grid admin-chart-grid"><section className="section-panel chart-panel"><div className="panel-heading"><div><div className="eyebrow">PLACEMENT BY BRANCH</div><h2>Students and selected</h2></div></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.branchWise} margin={{ left: -20, right: 10, top: 10, bottom: 4 }}><CartesianGrid vertical={false} stroke="#e9eee9" /><XAxis dataKey="branch" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="students" fill="#dce7df" radius={[4, 4, 0, 0]} /><Bar dataKey="placed" fill="#19745d" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></section><section className="section-panel chart-panel"><div className="panel-heading"><div><div className="eyebrow">PLACEMENT VS INTERNSHIP</div><h2>Opportunity activity</h2></div></div><div className="comparison-list">{data.typeComparison.map((row) => <div className="comparison-row" key={row.type}><span>{row.type}</span><strong>{row.opportunities}</strong><small>roles</small><strong>{row.applications}</strong><small>applications</small><strong>{row.selected}</strong><small>selected</small></div>)}</div></section></div><section className="section-panel section-spaced"><div className="panel-heading"><div><div className="eyebrow">ROLE PERFORMANCE</div><h2>Recent opportunity activity</h2></div></div>{data.opportunityStats?.length ? <div className="section-panel table-wrap inset-table"><table><thead><tr><th>Role</th><th>Company</th><th>Type</th><th>Status</th><th>Applications</th><th>Vacancies</th></tr></thead><tbody>{data.opportunityStats.map((row) => <tr key={`${row.title}-${row.company}`}><td>{row.title}</td><td>{row.company}</td><td>{row.type}</td><td>{row.status}</td><td>{row.applications}</td><td>{row.vacancies}</td></tr>)}</tbody></table></div> : <EmptyState title="No opportunity activity yet" message="Analytics will populate as roles and applications are created." />}</section></>}</>;
}

export function CompaniesPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [selected, setSelected] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [notice, setNotice] = useState('');
  const blank = { name: '', category: 'Software Development Company', industry: '', website: '', location: '', description: '', contactName: '', contactEmail: '', contactPhone: '' };
  const [form, setForm] = useState(blank);
  const { data, error, loading, refresh } = useLoad('/companies', { page: 1, limit: 100, q: search || undefined, category: category || undefined });
  const categories = ['MNC', 'Indian IT Company', 'Startup', 'Product-Based Company', 'Software Development Company'];

  function reset() { setSelected(null); setForm(blank); }
  function startEdit(company) {
    setSelected(company._id);
    setForm({ name: company.name || '', category: company.category || 'Software Development Company', industry: company.industry || '', website: company.website || '', location: company.location || '', description: company.description || '', contactName: company.contactName || '', contactEmail: company.contactEmail || '', contactPhone: company.contactPhone || '' });
  }
  async function save(event) {
    event.preventDefault(); setActionError(null); setNotice('');
    try {
      if (selected) await api.patch(`/companies/${selected}`, form);
      else await api.post('/companies', form);
      setNotice(selected ? 'Company updated.' : 'Company created.'); reset(); refresh();
    } catch (issue) { setActionError(issue); }
  }
  async function remove(company) {
    if (!window.confirm(`Delete ${company.name}? Deletion is blocked while opportunities or placement drives reference it.`)) return;
    setActionError(null);
    try { await api.delete(`/companies/${company._id}`); if (selected === company._id) reset(); setNotice('Company deleted.'); refresh(); }
    catch (issue) { setActionError(issue); }
  }
  if (loading) return <Loading label="Loading companies" />;

  return <><PageHeading eyebrow="EMPLOYER DIRECTORY" title="Company management" description="Search, categorize, add, edit, review, and safely delete employer records." />
    <ErrorNotice error={error || actionError} />{notice && <SuccessNotice>{notice}</SuccessNotice>}
    <div className="filter-bar"><label className="search-field"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search company name" /></label><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select><span className="result-count">{data?.total ?? 0} companies</span></div>
    <form className="section-panel form-panel" onSubmit={save}><div className="panel-heading"><div><div className="eyebrow">{selected ? 'EDIT COMPANY' : 'ADD COMPANY'}</div><h2>{selected ? 'Company details' : 'Register a company'}</h2></div><div className="button-row">{selected && <button type="button" className="button button-line" onClick={reset}>Cancel edit</button>}<button className="button button-dark">{selected ? 'Save changes' : 'Add company'}</button></div></div>
      <div className="form-grid"><Field label="Company name"><input required maxLength="120" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field><Field label="Category"><select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select></Field><Field label="Industry"><input value={form.industry} onChange={(event) => setForm({ ...form, industry: event.target.value })} /></Field><Field label="Website"><input type="url" value={form.website} onChange={(event) => setForm({ ...form, website: event.target.value })} /></Field><Field label="Location"><input value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} /></Field><Field label="Contact name"><input value={form.contactName} onChange={(event) => setForm({ ...form, contactName: event.target.value })} /></Field><Field label="Contact email"><input type="email" value={form.contactEmail} onChange={(event) => setForm({ ...form, contactEmail: event.target.value })} /></Field><Field label="Contact phone"><input value={form.contactPhone} onChange={(event) => setForm({ ...form, contactPhone: event.target.value })} /></Field><Field label="Description"><textarea value={form.description} maxLength="4000" onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field></div>
    </form>
    <section className="section-panel section-spaced"><div className="panel-heading"><div><div className="eyebrow">EMPLOYERS</div><h2>Available companies</h2></div></div>{data?.items?.length ? <div className="compact-list">{data.items.map((company) => <div className="compact-row" key={company._id}><span className="company-avatar">{company.name?.slice(0, 1)}</span><span className="row-main"><strong>{company.name}</strong><small>{company.category || 'Software Development Company'} Ã‚Â· {company.location || company.industry || 'Details available'}</small></span><span className="button-row"><button type="button" className="text-button" onClick={() => startEdit(company)}>Edit</button><button type="button" className="text-button" onClick={() => remove(company)}>Delete</button></span></div>)}</div> : <EmptyState title="No companies found" message="Adjust the search or category filter, or add a company." />}</section>
  </>;
}