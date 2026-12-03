import { useEffect, useMemo, useState } from 'react';
import { Activity, ArrowDownRight, ArrowRight, Check, ChevronDown, Clock3, ExternalLink, FileSearch, Globe2, History, Link2, LogOut, Menu, Search, ShieldCheck, Sparkles, Trash2, X } from 'lucide-react';
import api from './api';
import React from 'react'; 
import './styles.css';

function App() {
  const fetchFailureMessage = 'This website could not be fetched. It may require sign-in or block automated requests; try a public webpage that does not require an account.';
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [auth, setAuth] = useState({ name: '', email: '', password: '' });
  const [authBusy, setAuthBusy] = useState(false);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [records, setRecords] = useState([]);
  const [active, setActive] = useState(null);
  const [resultTab, setResultTab] = useState('overview');
  const [view, setView] = useState('workspace');
  const [mobileMenu, setMobileMenu] = useState(false);

  const token = localStorage.getItem('pagepilot_token');
  const totalLinks = useMemo(() => records.reduce((sum, item) => sum + (item.links?.length || 0), 0), [records]);

  async function loadRecords() {
    try {
      const { data } = await api.get('/scrapes');
      setRecords(data.records || []);
    } catch (e) { setError(e.response?.data?.message || 'Could not load your scrape history.'); }
  }

  useEffect(() => {
    if (token) {
      api.get('/auth/me').then(({ data }) => { setUser(data.user); loadRecords(); })
        .catch(() => { localStorage.removeItem('pagepilot_token'); setUser(null); });
    }
  }, []);

  async function submitAuth(e) {
    e.preventDefault(); setError(''); setAuthBusy(true);
    try {
      const endpoint = authMode === 'register' ? '/auth/register' : '/auth/login';
      const { data } = await api.post(endpoint, auth);
      localStorage.setItem('pagepilot_token', data.token);
      setUser(data.user); setNotice(`Welcome ${data.user.name.split(' ')[0]}!`); setAuth({ name: '', email: '', password: '' });
      await loadRecords();
    } catch (e) { setError(e.response?.data?.message || 'Unable to connect to the API. Check that the backend is running.'); }
    finally { setAuthBusy(false); }
  }

  function logout() {
    localStorage.removeItem('pagepilot_token'); setUser(null); setRecords([]); setActive(null); setView('workspace'); setNotice('You have been signed out.');
  }

  async function scrape(e) {
    e.preventDefault(); setError(''); setNotice(''); setActive(null);
    if (!/^https?:\/\//i.test(url.trim())) { setError('Please include http:// or https:// in your website URL.'); return; }
    setBusy(true);
    try {
      const { data } = await api.post('/scrapes', { url: url.trim() });
      setActive(data.record); setResultTab('overview'); setRecords(prev => [data.record, ...prev]); setUrl('');
      setNotice('Your webpage has been scraped and saved to MongoDB.');
    } catch (e) {
      const message = e.response?.data?.message;
      setError(message?.trim().toLowerCase() === 'fetch failed' ? fetchFailureMessage : message || 'Scraping failed. Please try another public website.');
    }
    finally { setBusy(false); }
  }

  async function deleteRecord(id) {
    if (!window.confirm('Delete this saved scrape?')) return;
    try {
      await api.delete(`/scrapes/${id}`);
      setRecords(prev => prev.filter(r => r._id !== id));
      if (active?._id === id) setActive(null);
      setNotice('Record deleted.');
    } catch (e) { setError(e.response?.data?.message || 'Could not delete this record.'); }
  }

  function openLatestLinks() {
    if (!records.length) {
      setView('workspace');
      setNotice('Scrape a webpage first to discover links.');
      return;
    }
    setError('');
    setActive(records[0]);
    setView('workspace');
    setResultTab('links');
    setMobileMenu(false);
  }

  const date = value => new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const displayError = error.trim().toLowerCase() === 'fetch failed' ? fetchFailureMessage : error;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? 'open' : ''}`}>
        <div className="side-label">WORKSPACE</div>
        <button className={`nav-item ${view === 'workspace' ? 'selected' : ''}`} onClick={() => { setView('workspace'); setMobileMenu(false); }}><Search size={17}/> Scraper <span className="nav-dot"/></button>
        <button className={`nav-item ${view === 'history' ? 'selected' : ''}`} onClick={() => { setView('history'); setMobileMenu(false); }}><History size={17}/> History <span className="nav-count">{records.length}</span></button>
        <div className="sidebar-bottom">
          <div className="side-card"><div className="side-card-icon"><ShieldCheck size={17}/></div><strong>Your data, private.</strong><p>Only you can access the pages saved to your account.</p></div>
          {user && <div className="profile"><div className="avatar">{user.name?.charAt(0).toUpperCase()}</div><div className="profile-text"><strong>{user.name}</strong><span>{user.email}</span></div><button className="icon-btn" title="Sign out" onClick={logout}><LogOut size={17}/></button></div>}
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-toggle icon-btn" onClick={() => setMobileMenu(!mobileMenu)}><Menu size={20}/></button>
          <div className="breadcrumb">Workspace <span>/</span> <b>{view === 'history' ? 'Scrape history' : 'Website scraper'}</b></div>
          <div className="topbar-right"><span className="status"><i/> API workspace</span>{user && <span className="top-user">{user.name}</span>}</div>
        </header>

        {!user ? (
          <section className="auth-wrap">
            <div className="auth-art">
              <div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/>
              <div className="art-window"><div className="window-bar"><i/><i/><i/><span>pagepilot.app</span></div><div className="window-content"><div className="mock-line short"/><div className="mock-line long"/><div className="mock-grid"><div/><div/><div/></div><div className="mock-line medium"/></div></div>
              <div className="floating-chip chip-a"><Sparkles size={15}/> Clean data, instantly</div><div className="floating-chip chip-b"><Check size={15}/> Saved to database</div>
              <div className="art-copy"><span className="eyebrow">A CLEARER VIEW OF THE WEB</span><h1>Turn any webpage<br/>into <em>useful insight.</em></h1><p>Collect page details, discover links and keep your research organised in one calm workspace.</p></div>
            </div>
            <div className="auth-panel">
              <div className="auth-mobile-brand"><span className="brand-mark"><FileSearch size={20}/></span> page<span className="brand-accent">pilot</span></div>
              <span className="eyebrow">GET STARTED</span><h2>{authMode === 'login' ? 'Welcome back.' : 'Create your account.'}</h2><p className="muted">{authMode === 'login' ? 'Sign in to continue to your workspace.' : 'A few details and you are ready to explore.'}</p>
              <form className="auth-form" onSubmit={submitAuth}>
                {authMode === 'register' && <label>Full name<input value={auth.name} onChange={e => setAuth({...auth, name:e.target.value})} placeholder="Your name" required minLength="2"/></label>}
                <label>Email address<input type="email" value={auth.email} onChange={e => setAuth({...auth, email:e.target.value})} placeholder="you@example.com" required/></label>
                <label>Password<input type="password" value={auth.password} onChange={e => setAuth({...auth, password:e.target.value})} placeholder="At least 8 characters" required minLength="8"/></label>
                {error && <div className="alert error"><X size={16}/>{error}</div>}
                <button className="primary-btn full" disabled={authBusy}>{authBusy ? 'Please wait…' : authMode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={17}/></button>
              </form>
              <p className="switch-auth">{authMode === 'login' ? "New to PagePilot?" : 'Already have an account?'} <button onClick={() => {setAuthMode(authMode === 'login' ? 'register' : 'login'); setError('');}}>{authMode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
              <div className="auth-foot"><ShieldCheck size={15}/> Secure access powered by JWT authentication</div>
            </div>
          </section>
        ) : (
          <div className="content">
            <div className="page-heading">
              <div><span className="eyebrow">{view === 'history' ? 'YOUR COLLECTION' : 'WEB RESEARCH, SIMPLIFIED'}</span><h1>{view === 'history' ? 'Scrape history' : 'Website scraper'}</h1><p>{view === 'history' ? 'Revisit the pages you have collected.' : 'Extract the essentials from a webpage in seconds.'}</p></div>
              <div className="heading-decoration"><div className="deco-circle"><Globe2 size={25}/></div><span>Explore<br/>the web</span></div>
            </div>

            {notice && <div className="alert success"><Check size={16}/>{notice}<button onClick={() => setNotice('')}><X size={15}/></button></div>}
            {displayError && <div className="alert error"><X size={16}/>{displayError}<button onClick={() => setError('')}><X size={15}/></button></div>}

            {view === 'workspace' ? (
              <>
                <section className="scrape-card">
                  <div className="scrape-card-top"><div className="scrape-icon"><Link2 size={20}/></div><div><h3>Enter a website URL</h3><p>We’ll collect its title, description, headings and links.</p></div><span className="secure-tag"><ShieldCheck size={14}/> Public pages only</span></div>
                  <form className="url-form" onSubmit={scrape}><div className="url-input-wrap"><Globe2 size={18}/><input type="url" placeholder="https://example.com" value={url} onChange={e => setUrl(e.target.value)} required/></div><button className="primary-btn" disabled={busy}>{busy ? <><span className="spinner"/> Scraping…</> : <>Scrape website <ArrowDownRight size={17}/></>}</button></form>
                  <div className="form-hint"><span><i/> Ready to collect</span><span>HTTP / HTTPS supported</span><span>Up to 12 seconds per page</span></div>
                </section>

                {active ? <ScrapeResult record={active} date={date} tab={resultTab} onTabChange={setResultTab}/> : <section className="empty-state"><div className="empty-illustration"><div className="empty-ring"/><div className="empty-paper"><div/><div/><div/><div/></div><span className="empty-spark">✳</span></div><h3>Your next discovery starts here.</h3><p>Paste a public webpage URL above. Your extracted content will appear here and be saved to your history.</p><div className="empty-steps"><span><b>01</b> Add a URL</span><ArrowRight size={14}/><span><b>02</b> Extract details</span><ArrowRight size={14}/><span><b>03</b> Review results</span></div></section>}
              </>
            ) : (
              <section className="history-card">
                <div className="section-head"><div><h3>Saved webpages</h3><p>{records.length} {records.length === 1 ? 'record' : 'records'} in your collection</p></div><span className="history-total"><History size={16}/>{records.length} saved</span></div>
                {records.length ? <div className="history-list">{records.map(record => <div className="history-row" key={record._id}><div className="history-favicon"><Globe2 size={19}/></div><div className="history-info"><strong>{record.title || record.domain}</strong><span>{record.domain} · {date(record.createdAt)}</span></div><span className="link-count"><Link2 size={14}/>{record.links?.length || 0} links</span><button className="text-btn" onClick={() => {setActive(record); setResultTab('overview'); setView('workspace');}}>View <ArrowRight size={15}/></button><button className="icon-btn danger-btn" title="Delete record" onClick={() => deleteRecord(record._id)}><Trash2 size={16}/></button></div>)}</div> : <div className="history-empty"><History size={28}/><h3>No saved pages yet</h3><p>Scrape your first website to see it here.</p><button className="primary-btn" onClick={() => setView('workspace')}>Start scraping <ArrowRight size={16}/></button></div>}
              </section>
            )}
            <div className="stats-row">
              <button type="button" className="stat-card stat-action" onClick={() => { setView('history'); setMobileMenu(false); }} aria-label={`Open scrape history, ${records.length} pages collected`}>
                <span className="stat-icon"><FileSearch size={17}/></span><span className="stat-copy"><strong>{records.length}</strong><small>Pages collected</small><span className="stat-action-hint">Open history <ArrowRight size={13}/></span></span>
              </button>
              <button type="button" className="stat-card stat-action" onClick={openLatestLinks} aria-label={`Open latest scrape links, ${totalLinks} links discovered`}>
                <span className="stat-icon"><Link2 size={17}/></span><span className="stat-copy"><strong>{totalLinks}</strong><small>Links discovered</small><span className="stat-action-hint">View latest links <ArrowRight size={13}/></span></span>
              </button>
              <button type="button" className="stat-card stat-action" onClick={() => { setError(''); setNotice('Your saved pages are private to your account.'); }} aria-label="Show workspace privacy status">
                <span className="stat-icon"><Activity size={17}/></span><span className="stat-copy"><strong>Private</strong><small>Your personal workspace</small><span className="stat-action-hint">Privacy status <ArrowRight size={13}/></span></span>
              </button>
            </div>
          </div>
        )}
        <footer className="footer"><span>© 2026 PagePilot</span><span>Built for curious minds <Sparkles size={13}/></span></footer>
      </main>
    </div>
  );
}

function ScrapeResult({ record, date, tab, onTabChange }) {
  return <section className="result-card">
    <div className="result-top"><div><span className="eyebrow">EXTRACTION COMPLETE</span><h2>{record.title}</h2><a href={record.url} target="_blank" rel="noreferrer">{record.domain} <ExternalLink size={13}/></a></div><span className="saved-badge"><Check size={14}/> Saved</span></div>
    <div className="result-metrics"><div><strong>{record.headings?.length || 0}</strong><span>Headings</span></div><div><strong>{record.links?.length || 0}</strong><span>Links found</span></div><div><strong>{date(record.createdAt)}</strong><span>Date collected</span></div></div>
    <div className="tabs"><button className={tab==='overview'?'active':''} onClick={()=>onTabChange('overview')}>Overview</button><button className={tab==='headings'?'active':''} onClick={()=>onTabChange('headings')}>Headings <small>{record.headings?.length || 0}</small></button><button className={tab==='links'?'active':''} onClick={()=>onTabChange('links')}>Links <small>{record.links?.length || 0}</small></button><button className={tab==='text'?'active':''} onClick={()=>onTabChange('text')}>Text preview</button></div>
    <div className="tab-content">
      {tab==='overview' && <><h4>Page description</h4><p className="description">{record.description || 'No meta description was found for this page.'}</p><h4>About this extraction</h4><p className="muted small-copy">Page details were extracted from the public HTML response and stored in your personal scrape history.</p></>}
      {tab==='headings' && (record.headings?.length ? <ul className="heading-list">{record.headings.map((h,i)=><li key={i}><span>H</span>{h}</li>)}</ul> : <p className="muted">No headings found.</p>)}
      {tab==='links' && (record.links?.length ? <div className="links-list">{record.links.map((l,i)=><a key={i} href={l.url} target="_blank" rel="noreferrer"><span>{l.text}</span><ExternalLink size={14}/></a>)}</div> : <p className="muted">No links found.</p>)}
      {tab==='text' && <p className="text-preview">{record.textPreview || 'No readable text was found.'}</p>}
    </div>
  </section>;
}

export default App;
