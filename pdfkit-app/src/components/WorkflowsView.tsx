import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FilePlus2,
  Play,
  Plus,
  Save,
  Trash2,
  Workflow,
  XCircle,
} from 'lucide-react';
import {
  formatPdfBytes,
  type BatchItemInput,
  type BatchItemResult,
  type PageNumberPosition,
  type RotationDelta,
  type SavedWorkflowDefinition,
  type WorkflowStep,
} from '@jsondesk/pdf-core';
import { openPdfFilesDialog, saveBinaryFileDialog } from '../services/tauriBridge.ts';
import { usePdfKit } from '../state/PdfKitContext.tsx';
import { pdfWorkerClient } from '../workers/pdfWorkerClient.ts';
import { ProGate } from './ProGate.tsx';

function describeStep(step: WorkflowStep): string {
  switch (step.type) {
    case 'watermark':
      return `Watermark ("${step.options.text}")`;
    case 'pageNumbers':
      return `Page Numbers (${step.options.position ?? 'bottom-center'})`;
    case 'rotate':
      return `Rotate (${step.delta}°)`;
    case 'compress':
      return step.stripMetadata ? 'Compress + Strip Metadata' : 'Compress Streams';
  }
}

export const WorkflowsView: React.FC = () => {
  const {
    activeDoc,
    canUse,
    workflows,
    saveWorkflowDefinition,
    deleteWorkflowDefinition,
    openPdfBytes,
    runTask,
    showToast,
    isProcessing,
  } = usePdfKit();

  // Workflow builder form state
  const [wfName, setWfName] = useState<string>('');
  const [wfDescription, setWfDescription] = useState<string>('');
  const [useWatermark, setUseWatermark] = useState<boolean>(true);
  const [watermarkText, setWatermarkText] = useState<string>('CONFIDENTIAL');
  const [usePageNumbers, setUsePageNumbers] = useState<boolean>(true);
  const [pageNumberPos, setPageNumberPos] = useState<PageNumberPosition>('bottom-center');
  const [useRotate, setUseRotate] = useState<boolean>(false);
  const [rotateDelta, setRotateDelta] = useState<RotationDelta>(90);
  const [useCompress, setUseCompress] = useState<boolean>(true);
  const [stripMetadata, setStripMetadata] = useState<boolean>(true);

  // Batch files queue & results
  const [batchFiles, setBatchFiles] = useState<BatchItemInput[]>([]);
  const [batchResults, setBatchResults] = useState<BatchItemResult[]>([]);

  if (!canUse('savedWorkflows') || !canUse('batchProcessing')) {
    return <ProGate feature="savedWorkflows" />;
  }

  const buildCurrentSteps = (): WorkflowStep[] => {
    const steps: WorkflowStep[] = [];
    if (useRotate) {
      steps.push({ type: 'rotate', delta: rotateDelta });
    }
    if (useWatermark && watermarkText.trim()) {
      steps.push({
        type: 'watermark',
        options: { text: watermarkText.trim(), opacity: 0.22, rotationDegrees: 40 },
      });
    }
    if (usePageNumbers) {
      steps.push({
        type: 'pageNumbers',
        options: { position: pageNumberPos, format: 'Page {n} of {total}' },
      });
    }
    if (useCompress) {
      steps.push({ type: 'compress', stripMetadata });
    }
    return steps;
  };

  const handleSaveWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = wfName.trim();
    if (!trimmed) {
      showToast('Enter a workflow name first.', 'error');
      return;
    }
    const steps = buildCurrentSteps();
    if (steps.length === 0) {
      showToast('Enable at least one step before saving a workflow.', 'error');
      return;
    }

    const now = Date.now();
    const def: SavedWorkflowDefinition = {
      id: '',
      name: trimmed,
      description: wfDescription.trim() || steps.map(describeStep).join(' → '),
      steps,
      createdAtMs: now,
      updatedAtMs: now,
    };

    try {
      await saveWorkflowDefinition(def);
      setWfName('');
      setWfDescription('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save workflow.', 'error');
    }
  };

  const handleAddBatchPdfs = async () => {
    const picked = await openPdfFilesDialog(true);
    if (picked.length === 0) return;
    setBatchFiles((prev) => [
      ...prev,
      ...picked.map((f) => ({ name: f.name, bytes: f.bytes })),
    ]);
    showToast(`Added ${picked.length} PDF${picked.length === 1 ? '' : 's'} to batch queue`, 'success');
  };

  const handleAddActiveToBatch = () => {
    if (!activeDoc) {
      showToast('No active PDF is currently open.', 'info');
      return;
    }
    setBatchFiles((prev) => [...prev, { name: activeDoc.name, bytes: activeDoc.bytes.slice() }]);
    showToast(`Added "${activeDoc.name}" to batch queue`, 'success');
  };

  const runStepsOnBatch = async (label: string, steps: WorkflowStep[]) => {
    if (steps.length === 0) {
      showToast('Select at least one processing step.', 'error');
      return;
    }
    const items: BatchItemInput[] =
      batchFiles.length > 0
        ? batchFiles
        : activeDoc
          ? [{ name: activeDoc.name, bytes: activeDoc.bytes.slice() }]
          : [];

    if (items.length === 0) {
      showToast('Add at least one PDF file to the batch queue first.', 'error');
      return;
    }

    const results = await runTask(
      `Running "${label}" on ${items.length} ${items.length === 1 ? 'file' : 'files'}...`,
      (onProgress) => pdfWorkerClient.runBatchWorkflow(items, steps, onProgress),
    );
    if (results) {
      setBatchResults(results);
      const okCount = results.filter((r) => r.ok).length;
      showToast(`Completed batch workflow: ${okCount}/${results.length} succeeded`, 'success');
    }
  };

  return (
    <div className="workspace-scroll" data-testid="workflows-workspace">
      <div className="workspace-header">
        <div>
          <h1 className="workspace-title">
            <Workflow size={22} />
            Batch &amp; Saved Workflows
            <span className="badge badge-success">PRO</span>
          </h1>
          <p className="workspace-subtitle">
            Build reusable local PDF pipelines (Watermark, Page Numbers, Rotate, Compress) and run
            them across multiple PDFs in one click.
          </p>
        </div>
        <div className="workspace-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void handleAddBatchPdfs()}
          >
            <Plus size={15} />
            Add Batch PDFs
          </button>
          <button
            type="button"
            className="btn"
            disabled={!activeDoc}
            onClick={handleAddActiveToBatch}
          >
            <FilePlus2 size={15} />
            Queue Active PDF
          </button>
        </div>
      </div>

      <div className="grid-2">
        {/* Builder Card */}
        <form className="card stack-md" onSubmit={(e) => void handleSaveWorkflow(e)}>
          <h2 className="card-title">Create &amp; Save Workflow</h2>

          <div className="field">
            <label className="field-label" htmlFor="workflow-name-input">
              Workflow Name
            </label>
            <input
              id="workflow-name-input"
              type="text"
              className="input"
              value={wfName}
              onChange={(e) => setWfName(e.target.value)}
              placeholder="e.g. Client Packet Finalize"
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="workflow-desc-input">
              Description (optional)
            </label>
            <input
              id="workflow-desc-input"
              type="text"
              className="input"
              value={wfDescription}
              onChange={(e) => setWfDescription(e.target.value)}
              placeholder="Watermark, stamp page numbers, and compress"
            />
          </div>

          <div className="stack-sm">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={useWatermark}
                onChange={(e) => setUseWatermark(e.target.checked)}
              />
              Add Watermark
            </label>
            {useWatermark && (
              <input
                type="text"
                className="input"
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                aria-label="Workflow watermark text"
              />
            )}

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={usePageNumbers}
                onChange={(e) => setUsePageNumbers(e.target.checked)}
              />
              Add Page Numbers
            </label>
            {usePageNumbers && (
              <select
                className="select"
                value={pageNumberPos}
                onChange={(e) => setPageNumberPos(e.target.value as PageNumberPosition)}
                aria-label="Workflow page number position"
              >
                <option value="bottom-center">Bottom Center</option>
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="top-center">Top Center</option>
                <option value="top-right">Top Right</option>
              </select>
            )}

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={useRotate}
                onChange={(e) => setUseRotate(e.target.checked)}
              />
              Rotate All Pages
            </label>
            {useRotate && (
              <select
                className="select"
                value={rotateDelta}
                onChange={(e) => setRotateDelta(Number(e.target.value) as RotationDelta)}
                aria-label="Workflow rotation angle"
              >
                <option value={90}>90° Clockwise</option>
                <option value={180}>180°</option>
                <option value={270}>270° (90° CCW)</option>
              </select>
            )}

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={useCompress}
                onChange={(e) => setUseCompress(e.target.checked)}
              />
              Compress Output PDF
            </label>
            {useCompress && (
              <label className="checkbox-row" style={{ paddingLeft: 20 }}>
                <input
                  type="checkbox"
                  checked={stripMetadata}
                  onChange={(e) => setStripMetadata(e.target.checked)}
                />
                Strip metadata during compression
              </label>
            )}
          </div>

          <div className="row-wrap">
            <button type="submit" className="btn btn-primary">
              <Save size={14} />
              Save Workflow
            </button>
            <button
              type="button"
              className="btn"
              disabled={isProcessing}
              onClick={() => void runStepsOnBatch(wfName.trim() || 'Custom Pipeline', buildCurrentSteps())}
            >
              <Play size={14} />
              Run Now on {batchFiles.length > 0 ? `${batchFiles.length} Queued` : 'Active PDF'}
            </button>
          </div>
        </form>

        {/* Saved Workflows + Batch Queue */}
        <div className="stack-md">
          <div className="card">
            <h2 className="card-title">Saved Workflows ({workflows.length})</h2>
            {workflows.length === 0 ? (
              <p className="muted-text" style={{ margin: 0 }}>
                No saved workflows yet. Configure steps on the left and click &ldquo;Save Workflow&rdquo;.
              </p>
            ) : (
              <div className="item-list" data-testid="saved-workflows-list">
                {workflows.map((wf) => (
                  <div key={wf.id} className="item-row">
                    <div className="item-row-info">
                      <div className="item-row-title">{wf.name}</div>
                      <div className="item-row-sub">
                        {wf.description} ({wf.steps.length} {wf.steps.length === 1 ? 'step' : 'steps'})
                      </div>
                    </div>
                    <div className="row-wrap">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={isProcessing}
                        onClick={() => void runStepsOnBatch(wf.name, wf.steps)}
                      >
                        <Play size={13} />
                        Replay
                      </button>
                      <button
                        type="button"
                        className="btn btn-icon btn-sm btn-danger"
                        aria-label={`Delete workflow ${wf.name}`}
                        onClick={() => void deleteWorkflowDefinition(wf.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="card-title">
              Batch Input Queue ({batchFiles.length})
              {batchFiles.length > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setBatchFiles([])}
                >
                  Clear
                </button>
              )}
            </h2>
            {batchFiles.length === 0 ? (
              <p className="muted-text" style={{ margin: 0 }}>
                No batch files queued — running a workflow will target the currently active PDF
                {activeDoc ? ` (${activeDoc.name})` : ''}.
              </p>
            ) : (
              <div className="item-list">
                {batchFiles.map((item, idx) => (
                  <div key={`${item.name}-${idx}`} className="item-row">
                    <div className="item-row-info">
                      <div className="item-row-title">{item.name}</div>
                      <div className="item-row-sub">{formatPdfBytes(item.bytes.byteLength)}</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-icon btn-sm btn-danger"
                      aria-label={`Remove ${item.name} from batch`}
                      onClick={() => setBatchFiles((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Batch Results */}
      {batchResults.length > 0 && (
        <div className="card" style={{ marginTop: 16 }}>
          <h2 className="card-title">Batch Execution Results ({batchResults.length})</h2>
          <div className="item-list">
            {batchResults.map((res, idx) => (
              <div key={`${res.name}-${idx}`} className="item-row">
                <div className="item-row-info">
                  <div className="item-row-title row-wrap">
                    {res.ok ? (
                      <CheckCircle2 size={15} style={{ color: 'var(--success)' }} />
                    ) : (
                      <XCircle size={15} style={{ color: 'var(--danger)' }} />
                    )}
                    {res.name}
                  </div>
                  <div className="item-row-sub">
                    {res.ok && res.outputBytes !== undefined
                      ? `${formatPdfBytes(res.originalBytes)} → ${formatPdfBytes(res.outputBytes)}`
                      : res.error ?? 'Failed'}
                  </div>
                </div>
                {res.ok && res.bytes && (
                  <div className="row-wrap">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        void openPdfBytes(
                          res.name.replace(/\.pdf$/i, '-processed.pdf'),
                          res.bytes!,
                          null,
                          true,
                        )
                      }
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={async () => {
                        const outName = res.name.replace(/\.pdf$/i, '-processed.pdf');
                        const saved = await saveBinaryFileDialog(outName, res.bytes!);
                        if (saved.saved) showToast(`Saved ${saved.fileName}`, 'success');
                      }}
                    >
                      <Download size={13} />
                      Save
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
