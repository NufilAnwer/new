import type { EntitlementService } from '@jsondesk/licensing';
import { AppProvider, useApp } from './state/AppContext';
import { Sidebar } from './components/Sidebar';
import { EditorView } from './components/EditorView';
import { TreeViewerView } from './components/TreeViewerView';
import { CompareView } from './components/CompareView';
import { WorkspacesView } from './components/WorkspacesView';
import { SettingsView } from './components/SettingsView';
import { UpgradeView } from './components/UpgradeView';

function AppShell() {
  const { nav, toast } = useApp();

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-area">
        {nav === 'editor' && <EditorView />}
        {nav === 'tree' && <TreeViewerView />}
        {nav === 'compare' && <CompareView />}
        {nav === 'workspaces' && <WorkspacesView />}
        {nav === 'settings' && <SettingsView />}
        {nav === 'upgrade' && <UpgradeView />}
      </main>
      {toast && (
        <div className={`toast ${toast.kind}`} role="status" aria-live="polite">
          {toast.text}
        </div>
      )}
    </div>
  );
}

export function App({
  entitlementServiceOverride,
}: {
  entitlementServiceOverride?: EntitlementService;
} = {}) {
  return (
    <AppProvider entitlementServiceOverride={entitlementServiceOverride}>
      <AppShell />
    </AppProvider>
  );
}

export default App;
