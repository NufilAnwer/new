import {
  Code2,
  Crown,
  FolderKanban,
  GitCompare,
  Network,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { useApp, type NavSection } from '../state/AppContext';

interface NavEntry {
  id: NavSection;
  label: string;
  icon: typeof Code2;
  pro?: boolean;
}

const NAV_ITEMS: NavEntry[] = [
  { id: 'editor', label: 'Editor', icon: Code2 },
  { id: 'tree', label: 'Tree Viewer', icon: Network },
  { id: 'compare', label: 'Compare', icon: GitCompare, pro: true },
  { id: 'workspaces', label: 'Workspaces', icon: FolderKanban, pro: true },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'upgrade', label: 'Upgrade to Pro', icon: Crown },
];

export function Sidebar() {
  const { nav, setNav, license } = useApp();

  return (
    <aside className="sidebar" aria-label="Primary navigation">
      <div className="brand-header">
        <div className="brand-icon mono" aria-hidden="true">
          {'{}'}
        </div>
        <div>
          <div className="brand-title">JSONDesk</div>
          <div className="brand-sub">by Nufil Labs</div>
        </div>
      </div>

      <nav className="nav-list">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = nav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setNav(item.id)}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="nav-item-left">
                <Icon size={16} aria-hidden="true" />
                <span>{item.label}</span>
              </span>
              {item.pro && !license.isPro && <span className="badge badge-pro">Pro</span>}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className={`plan-pill ${license.isPro ? 'pro' : 'free'}`}>
            {license.isPro ? 'Pro Active' : 'Free Edition'}
          </span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>v1.0.0</span>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 11,
            color: 'var(--text-muted)',
          }}
        >
          <ShieldCheck size={13} aria-hidden="true" />
          <span>100% local JSON processing</span>
        </div>
      </div>
    </aside>
  );
}
