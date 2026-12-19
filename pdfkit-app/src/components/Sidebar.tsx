import React from 'react';
import {
  FileText,
  FolderOpen,
  Image,
  Layers,
  Lock,
  Minimize2,
  Scissors,
  Settings,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { formatPdfBytes } from '@jsondesk/pdf-core';
import { usePdfKit, type PdfKitNav } from '../state/PdfKitContext.tsx';

interface NavItemConfig {
  id: PdfKitNav;
  label: string;
  icon: React.ReactNode;
  proOnly?: boolean;
}

const CORE_NAV: NavItemConfig[] = [
  { id: 'library', label: 'Library', icon: <FolderOpen size={16} /> },
  { id: 'viewer', label: 'Viewer', icon: <FileText size={16} /> },
];

const PRO_NAV: NavItemConfig[] = [
  { id: 'merge', label: 'Merge', icon: <Layers size={16} />, proOnly: true },
  { id: 'split', label: 'Split', icon: <Scissors size={16} />, proOnly: true },
  { id: 'compress', label: 'Compress', icon: <Minimize2 size={16} />, proOnly: true },
  { id: 'images', label: 'Images to PDF', icon: <Image size={16} />, proOnly: true },
  { id: 'workflows', label: 'Workflows', icon: <Workflow size={16} />, proOnly: true },
];

const SYSTEM_NAV: NavItemConfig[] = [
  { id: 'settings', label: 'Settings', icon: <Settings size={16} /> },
  { id: 'upgrade', label: 'Upgrade', icon: <Sparkles size={16} /> },
];

export const Sidebar: React.FC = () => {
  const { nav, setNav, activeDoc, license } = usePdfKit();

  const renderItem = (item: NavItemConfig) => {
    const isActive = nav === item.id;
    const locked = Boolean(item.proOnly && !license.isPro);

    return (
      <button
        key={item.id}
        type="button"
        className={`nav-item ${isActive ? 'active' : ''}`}
        onClick={() => setNav(item.id)}
        aria-current={isActive ? 'page' : undefined}
        data-testid={`nav-${item.id}`}
      >
        {item.icon}
        <span className="nav-item-label">{item.label}</span>
        {item.proOnly && (
          <span className={`badge ${locked ? 'badge-pro' : 'badge-success'}`}>
            {locked ? <Lock size={9} /> : null}
            PRO
          </span>
        )}
      </button>
    );
  };

  return (
    <aside className="pdfkit-sidebar" aria-label="PDFKit Navigation">
      <div className="sidebar-brand">
        <div className="brand-mark" aria-hidden="true">
          <FileText size={18} />
        </div>
        <div className="brand-meta">
          <div className="brand-title">
            PDFKit
            <span className={`badge ${license.isPro ? 'badge-pro' : 'badge-free'}`}>
              {license.isPro ? 'PRO' : 'FREE'}
            </span>
          </div>
          <span className="brand-sub">Nufil Labs · Local-First</span>
        </div>
      </div>

      <div>
        <div className="sidebar-section-label">Documents</div>
        <nav className="sidebar-nav">{CORE_NAV.map(renderItem)}</nav>
      </div>

      <div>
        <div className="sidebar-section-label">PDF Tools</div>
        <nav className="sidebar-nav">{PRO_NAV.map(renderItem)}</nav>
      </div>

      <div>
        <div className="sidebar-section-label">Application</div>
        <nav className="sidebar-nav">{SYSTEM_NAV.map(renderItem)}</nav>
      </div>

      <div className="sidebar-footer">
        {activeDoc ? (
          <div className="sidebar-active-doc" title={activeDoc.name}>
            <div className="sidebar-active-doc-name">{activeDoc.name}</div>
            <div className="sidebar-active-doc-meta">
              {activeDoc.metadata.pageCount}{' '}
              {activeDoc.metadata.pageCount === 1 ? 'page' : 'pages'} ·{' '}
              {formatPdfBytes(activeDoc.metadata.byteSize)}
            </div>
          </div>
        ) : (
          <div className="sidebar-active-doc">
            <div className="sidebar-active-doc-name">No PDF open</div>
            <div className="sidebar-active-doc-meta">Open a file or load sample</div>
          </div>
        )}
      </div>
    </aside>
  );
};
