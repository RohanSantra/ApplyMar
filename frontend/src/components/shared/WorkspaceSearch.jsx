import { useEffect, useState } from 'react';
import { Icon, Modal } from '../ui.jsx';
import { navigate } from '../../app/router.js';

export function WorkspaceSearch({ navigation }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setQuery(''); setOpen((value) => !value); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const items = [...navigation, { label: 'Notifications', path: '/notifications', icon: 'bell' }, { label: 'Public job listings', path: '/jobs', icon: 'search' }]
    .filter((item) => item.label.toLowerCase().includes(query.toLowerCase()));
  const go = (path) => { setOpen(false); navigate(path); };
  return <>
    <button type="button" className="workspace-search-trigger" onClick={() => { setQuery(''); setOpen(true); }} aria-label="Search workspace"><Icon name="search" size={16} /><span>Go to a page...</span><kbd>Ctrl K</kbd></button>
    {open && <Modal title="Where would you like to go?" onClose={() => setOpen(false)}><div className="command-search"><Icon name="search" size={19} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && items[0]) go(items[0].path); }} placeholder="Search workspace pages..." aria-label="Search workspace pages" /></div><div className="command-results">{items.length ? items.map((item) => <button key={item.path} type="button" onClick={() => go(item.path)}><span><Icon name={item.icon} size={18} /></span><strong>{item.label}</strong><Icon name="arrow" size={15} /></button>) : <p className="quiet-note">No matching pages. Try “jobs”, “profile”, or “notifications”.</p>}</div><p className="command-hint">Press Enter to open the first result. Escape to close.</p></Modal>}
  </>;
}
