import React, { useEffect, useState } from 'react';
import {
  ArrowRight, ChevronRight, Cloud, CloudOff, Download, HardDrive,
  LayoutGrid, LogIn, Menu, Plus, ReceiptText, Search, Settings2, Wallet, WifiOff,
} from 'lucide-react';
import { BillForm, BillView, Dialog } from './BillDialog';
import { billDate, money, sampleBill, services, storageKey, total } from './billing';
import { errorMessage, listBills, supabase } from './supabase';

function readLocal() {
  try {
    return { bills: JSON.parse(localStorage.getItem(storageKey) || '[]'), error: '' };
  } catch {
    return { bills: [], error: 'The bills saved on this device could not be read.' };
  }
}

function Sidebar({ page, navigate, open, close, settings }) {
  return <>
    {open && <button className="sidebar-scrim" aria-label="Close navigation" onClick={close} />}
    <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Navigation">
      <button type="button" className="brand" onClick={() => navigate('overview')}>
        <span className="brand-mark"><img src="/logo-mark.webp" alt="" /></span>
        <span><strong>Trip B Varakala</strong><small>Billing workspace</small></span>
      </button>
      <nav>
        <p className="nav-caption">Workspace</p>
        <button className={page === 'overview' ? 'active' : ''} aria-current={page === 'overview' ? 'page' : undefined} onClick={() => navigate('overview')}><LayoutGrid /> Overview</button>
        <button className={page === 'bills' ? 'active' : ''} aria-current={page === 'bills' ? 'page' : undefined} onClick={() => navigate('bills')}><ReceiptText /> All bills</button>
        <p className="nav-caption service-caption">Services</p>
        {Object.entries(services).map(([key, service]) => <button key={key}
          className={page === key ? 'active' : ''} aria-current={page === key ? 'page' : undefined} onClick={() => navigate(key)}>
          <service.icon /> {service.name}
        </button>)}
      </nav>
      <div className="sidebar-bottom"><button onClick={settings}><Settings2 /> Workspace settings</button></div>
    </aside>
  </>;
}

function Overview({ bills, add }) {
  const billed = bills.reduce((sum, bill) => sum + total(bill.items), 0);
  const stats = [
    { title: 'Total billed', value: money(billed), icon: Wallet, color: 'blue' },
    { title: 'Bills created', value: bills.length.toLocaleString('en-IN'), icon: ReceiptText, color: 'violet' },
  ];
  return <>
    <section className="hero">
      <div className="hero-content">
        <h1>Billing overview</h1>
        <p>Manage bills for your stays, adventures and rentals.</p>
        <button className="button hero-button" disabled={!add} onClick={add}><Plus size={18} /> Create a bill</button>
      </div>
    </section>
    <div className="stats" aria-label="Billing totals">
      {stats.map(stat => <section className="stat" key={stat.title}>
        <span className={`tile ${stat.color}`}><stat.icon size={21} /></span>
        <div><h2>{stat.title}</h2><strong>{stat.value}</strong></div>
      </section>)}
    </div>
  </>;
}

function BillList({ bills, query, setQuery, view, sample, add, loading, overview }) {
  return <section className="history" aria-label="Bills">
    <div className="history-header">
      <div><h2>{overview ? 'Recent bills' : 'Bills'}</h2><p>{bills.length} {bills.length === 1 ? 'bill' : 'bills'}</p></div>
      <label className="search"><Search size={17} /><input type="search" aria-label="Search bills" placeholder="Search bills…" value={query} onChange={event => setQuery(event.target.value)} /></label>
    </div>
    <div className="table-area">
      <table className="bill-table" role="table" aria-label="Bill history">
        <thead role="rowgroup"><tr role="row"><th>Bill</th><th>Customer</th><th>Services</th><th className="amount-column">Amount</th><th className="open-column"><span className="sr-only">Open bill</span></th></tr></thead>
        <tbody role="rowgroup">{bills.map(bill => {
          const first = services[bill.items[0].service];
          return <tr key={bill.id} role="row">
            <td role="cell"><button className="bill-ref" onClick={() => view(bill)}>{bill.reference}</button><small>{billDate(bill.issued_at)}</small></td>
            <td role="cell"><strong>{bill.customer_name}</strong><small>{bill.customer_phone}</small></td>
            <td role="cell"><span className={`service-tag ${first.color}`}><first.icon size={14} />{first.name}</span>
              {bill.items.length > 1 && <span className="more-services" title={bill.items.slice(1).map(item => services[item.service].name).join(', ')}> +{bill.items.length - 1}</span>}</td>
            <td role="cell" className="amount-column"><strong>{money(total(bill.items))}</strong></td>
            <td role="cell" className="open-column"><button className="icon-button" onClick={() => view(bill)} aria-label={`View bill ${bill.reference}`}><ChevronRight size={19} /></button></td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    {!bills.length && <div className="empty-state">
      <span className="empty-mark"><ReceiptText size={28} strokeWidth={1.6} /></span>
      <h3>{loading ? 'Loading bills…' : query ? 'No matching bills' : 'No bills yet'}</h3>
      {!loading && (query
        ? <button className="text-button" onClick={() => setQuery('')}>Clear search</button>
        : <><p>New bills will appear here as soon as you save them.</p><div className="empty-actions">
          <button className="button secondary" disabled={!add} onClick={add}><Plus size={16} /> Add a bill</button>
          <button className="text-button" onClick={sample}>Preview sample <ArrowRight size={15} /></button>
        </div></>)}
    </div>}
  </section>;
}

function WorkspaceSettings({ session, install, installed, localCount, importBills, close }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(action, success = '') {
    setBusy(true);
    setMessage('');
    try {
      await action();
      setMessage(success);
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function login(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(async () => {
      const { error } = await supabase.auth.signInWithPassword({ email: form.get('email').trim(), password: form.get('password') });
      if (error) throw error;
      close();
    });
  }

  return <Dialog title="Workspace settings" onClose={close}>
    <div className="dialog-body form-body">
      <section>
        <h3>Bill storage</h3>
        {session ? <>
          <p className="muted">Signed in as {session.user.email}.</p>
          <div className="settings-actions">
            {!!localCount && <button className="button secondary" disabled={busy} onClick={() => run(importBills, 'Device bills imported.')}>Import {localCount} device {localCount === 1 ? 'bill' : 'bills'}</button>}
            <button className="button secondary" disabled={busy} onClick={() => run(async () => {
              const { error } = await supabase.auth.signOut({ scope: 'local' });
              if (error) throw error;
              close();
            })}>Sign out</button>
          </div>
        </> : <>
          <p className="muted">Bills are stored in this browser. Sign in with your Supabase staff account to use cloud storage.</p>
          {supabase ? <form className="field-grid" onSubmit={login}>
            <label>Staff email<input name="email" type="email" required autoComplete="username" /></label>
            <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
            <div className="span-two"><button className="button primary" type="submit" disabled={busy}><LogIn size={17} />{busy ? 'Signing in…' : 'Sign in'}</button></div>
          </form> : <p className="muted">Set the Supabase URL and publishable key to enable staff sign-in.</p>}
        </>}
      </section>
      <section className="install-section">
        <h3>Install Trip B Billing</h3>
        {installed ? <p className="muted">You’re using the installed app.</p>
          : install ? <button className="button secondary" onClick={install}><Download size={17} /> Install app</button>
            : <p className="muted">Use your browser’s install option. On iPhone or iPad, open Safari’s Share menu and choose Add to Home Screen.</p>}
      </section>
      {message && <p className="notice" role="status">{message}</p>}
    </div>
  </Dialog>;
}

export default function App() {
  const [page, setPage] = useState('overview');
  const [navOpen, setNavOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null);
  const [local, setLocal] = useState(readLocal);
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(!supabase);
  const [cloud, setCloud] = useState({ userId: null, bills: [], error: '' });
  const [reload, setReload] = useState(0);
  const [online, setOnline] = useState(navigator.onLine);
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true);
  const userId = session?.user.id;
  const cloudReady = cloud.userId === userId && !cloud.error;
  const bills = userId ? cloud.userId === userId ? cloud.bills : [] : authReady ? local.bills : [];
  const service = services[page];
  const pageTitle = service?.name || (page === 'overview' ? 'Overview' : 'All bills');

  useEffect(() => {
    const storage = event => { if (!event.key || event.key === storageKey) setLocal(readLocal()); };
    const network = () => setOnline(navigator.onLine);
    const installPrompt = event => { event.preventDefault(); setPrompt(event); };
    const installComplete = () => { setPrompt(null); setInstalled(true); };
    window.addEventListener('storage', storage);
    window.addEventListener('online', network);
    window.addEventListener('offline', network);
    window.addEventListener('beforeinstallprompt', installPrompt);
    window.addEventListener('appinstalled', installComplete);
    return () => {
      window.removeEventListener('storage', storage);
      window.removeEventListener('online', network);
      window.removeEventListener('offline', network);
      window.removeEventListener('beforeinstallprompt', installPrompt);
      window.removeEventListener('appinstalled', installComplete);
    };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      setAuthReady(true);
      if (event === 'SIGNED_OUT') {
        setModal(null);
        setCloud({ userId: null, bills: [], error: '' });
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId || !online) return;
    let current = true;
    listBills(userId).then(data => {
      if (current) setCloud({ userId, bills: data, error: '' });
    }).catch(error => {
      if (current) setCloud(previous => ({ userId, bills: previous.userId === userId ? previous.bills : [], error: errorMessage(error) }));
    });
    return () => { current = false; };
  }, [userId, reload, online]);

  function navigate(next) {
    setPage(next);
    setQuery('');
    setNavOpen(false);
    window.scrollTo(0, 0);
  }

  async function storeLocal(update) {
    const write = () => {
      const { bills: saved, error } = readLocal();
      if (error) throw new Error(error);
      const next = update(saved);
      localStorage.setItem(storageKey, JSON.stringify(next));
      setLocal({ bills: next, error: '' });
    };
    if (navigator.locks) await navigator.locks.request(storageKey, write);
    else write();
  }

  async function save(bill) {
    if (userId) {
      if (!online || !cloudReady) throw new Error('Reconnect to Supabase before saving a cloud bill.');
      const { error } = await supabase.from('trip_b_bills').insert({ ...bill, user_id: userId });
      if (error) {
        if (error.code !== '23505') throw new Error(errorMessage(error));
        const existing = await supabase.from('trip_b_bills').select('*').eq('id', bill.id).eq('user_id', userId).single();
        if (existing.error) throw new Error(errorMessage(error));
        bill = existing.data;
      }
      setCloud(previous => ({ ...previous, bills: [bill, ...previous.bills.filter(row => row.id !== bill.id)] }));
    } else {
      await storeLocal(previous => [bill, ...previous.filter(row => row.id !== bill.id)]);
    }
    setModal({ type: 'bill', bill });
  }

  async function importBills() {
    if (!online || !cloudReady) throw new Error('Reconnect to Supabase before importing device bills.');
    for (let start = 0; start < local.bills.length; start += 100) {
      const rows = local.bills.slice(start, start + 100).map(bill => ({ ...bill, user_id: userId }));
      const { error } = await supabase.from('trip_b_bills').upsert(rows, {
        onConflict: 'user_id,id', ignoreDuplicates: true, defaultToNull: false,
      });
      if (error) throw error;
    }
    setReload(value => value + 1);
  }

  const inScope = bills.filter(bill => !service || bill.items.some(item => item.service === page));
  const search = query.trim().toLowerCase();
  const visible = inScope.filter(bill => [
    bill.reference, bill.customer_name, bill.customer_phone, bill.customer_email,
    ...bill.items.map(item => services[item.service].name),
  ].some(field => field?.toLowerCase().includes(search)));
  const add = () => setModal({ type: 'form' });
  const close = () => setModal(null);
  const error = userId && cloud.userId === userId ? cloud.error : !userId ? local.error : '';
  const loading = !authReady || !!(userId && cloud.userId !== userId && online);
  const canAdd = authReady && (!userId || (online && cloudReady)) && !error;
  const showSignIn = supabase && authReady && !session && online;

  return <div className="app-shell">
    <Sidebar page={page} navigate={navigate} open={navOpen} close={() => setNavOpen(false)}
      settings={() => { setNavOpen(false); setModal({ type: 'settings' }); }} />
    <div className="workspace">
      <header className="topbar">
        <div className="breadcrumb"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setNavOpen(true)}><Menu size={22} /></button>
          <span className="crumb-root">Workspace</span><ChevronRight className="crumb-arrow" size={14} /><strong>{pageTitle}</strong></div>
        <div className="top-actions">
          {showSignIn ? <button className="storage-chip sign-in" onClick={() => setModal({ type: 'settings' })}>
            <LogIn size={15} /><span>Sign in</span>
          </button> : <button className="storage-chip" aria-label="Bill storage settings" onClick={() => setModal({ type: 'settings' })}>
            {!online ? <WifiOff size={15} /> : userId ? (cloudReady ? <Cloud size={15} /> : <CloudOff size={15} />) : <HardDrive size={15} />}
            <span>{!online ? 'Offline' : userId ? (cloudReady ? 'Supabase' : 'Cloud storage') : 'On this device'}</span>
          </button>}
          <button className="button primary" onClick={add} disabled={!canAdd}><Plus size={18} /> Add bill</button>
        </div>
      </header>
      <main className="main">
        {page === 'overview' ? <Overview bills={bills} add={canAdd ? add : undefined} /> : <div className="page-title">
          {service && <span className={`tile ${service.color}`}><service.icon size={24} /></span>}
          <div><h1>{pageTitle}</h1><p>{service ? 'Bills that include this service.' : 'Search and manage your saved bills.'}</p></div>
        </div>}
        {error && <div className="error banner" role="alert">{error}{userId && <button className="text-button" onClick={() => setReload(value => value + 1)}>Retry</button>}</div>}
        {userId && !online && <p className="notice">Reconnect to create cloud bills.</p>}
        <BillList bills={visible} query={query} setQuery={setQuery}
          overview={page === 'overview'} loading={loading} add={canAdd ? add : undefined}
          view={bill => setModal({ type: 'bill', bill })} sample={() => setModal({ type: 'sample' })} />
      </main>
    </div>
    {modal?.type === 'form' && <BillForm key="create" defaultService={service && page} onClose={close} onSave={save} />}
    {modal?.type === 'bill' && <BillView key={modal.bill.id} bill={modal.bill} onClose={close} />}
    {modal?.type === 'sample' && <BillView key="sample" bill={sampleBill} sample onClose={close} />}
    {modal?.type === 'settings' && <WorkspaceSettings session={session} close={close} installed={installed}
      localCount={local.bills.length} importBills={importBills} install={prompt && (async () => {
        setPrompt(null);
        await prompt.prompt();
      })} />}
  </div>;
}
