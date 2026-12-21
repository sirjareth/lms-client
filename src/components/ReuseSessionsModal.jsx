import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../services/api';
import { getTodayAtEndOfDay, toLocalDateInputValue, toLocalDateTimeInputValue } from '../utils/localDateTime';

const getId = (value) => (value?._id || value)?.toString();

export default function ReuseSessionsModal({ targetBatchId, targetBatchName, targetSessions = [], onClose, onCopy }) {
  const [sourceBatches, setSourceBatches] = useState([]);
  const [sourceBatchId, setSourceBatchId] = useState('');
  const [sessions, setSessions] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [step, setStep] = useState('select');
  const [drafts, setDrafts] = useState({});
  const [loadingBatches, setLoadingBatches] = useState(true);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [copying, setCopying] = useState(false);
  const [copyCompleted, setCopyCompleted] = useState(false);
  const [error, setError] = useState('');
  const [resultMessage, setResultMessage] = useState('');
  const errorAlertRef = useRef(null);
  const copyInProgressRef = useRef(false);

  useEffect(() => {
    if (!error || !errorAlertRef.current) return;

    errorAlertRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [error]);

  useEffect(() => {
    let active = true;
    api.getBatches()
      .then((response) => {
        const allBatches = Array.isArray(response) ? response : response?.batches || [];
        const currentBatch = allBatches.find((batch) => getId(batch) === getId(targetBatchId));
        const otherBatches = allBatches.filter((batch) => getId(batch) !== getId(targetBatchId));
        const available = currentBatch ? [currentBatch, ...otherBatches] : otherBatches;
        if (!active) return;
        setSourceBatches(available);
        setSourceBatchId(getId(currentBatch || available[0]) || '');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load batches.');
      })
      .finally(() => {
        if (active) setLoadingBatches(false);
      });

    return () => { active = false; };
  }, [targetBatchId]);

  useEffect(() => {
    if (!sourceBatchId) {
      setSessions([]);
      setSelectedIds([]);
      return undefined;
    }

    let active = true;
    setLoadingSessions(true);
    setError('');
    api.getSessionsByBatch(sourceBatchId)
      .then((response) => {
        const list = Array.isArray(response) ? response : response?.sessions || [];
        if (!active) return;
        setSessions(list);
        if (getId(sourceBatchId) === getId(targetBatchId)) {
          const mostRecentSession = [...list].sort((a, b) => (
            (Number(b.order) || 0) - (Number(a.order) || 0)
            || (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0)
          ))[0];
          setSelectedIds(mostRecentSession ? [getId(mostRecentSession)] : []);
        } else {
          setSelectedIds(list.map((session) => getId(session)));
        }
      })
      .catch((err) => {
        if (active) {
          setSessions([]);
          setSelectedIds([]);
          setError(err.message || 'Could not load sessions from that batch.');
        }
      })
      .finally(() => {
        if (active) setLoadingSessions(false);
      });

    return () => { active = false; };
  }, [sourceBatchId]);

  const selectedSessions = useMemo(
    () => sessions.filter((session) => selectedIds.includes(getId(session))),
    [sessions, selectedIds]
  );
  const allSelected = sessions.length > 0 && selectedIds.length === sessions.length;
  const canCopySchedule = selectedSessions.length > 0 && selectedSessions.every((session) => (
    session.status === 'scheduled' && Boolean(drafts[getId(session)]?.publishAt)
  ));

  const handleReviewDetails = () => {
    if (!selectedSessions.length) {
      setError('Select at least one session to reuse.');
      return;
    }

    const firstOrder = targetSessions.reduce(
      (highest, session) => Math.max(highest, Number(session.order) || 0),
      0
    ) + 1;
    const today = toLocalDateInputValue();
    const dueAt = toLocalDateTimeInputValue(getTodayAtEndOfDay());
    const nextDrafts = {};

    selectedSessions.forEach((session, index) => {
      const id = getId(session);
      nextDrafts[id] = {
        code: session.code || '',
        title: session.title || '',
        order: firstOrder + index,
        discussedAt: today,
        publishAt: session.status === 'scheduled' && session.publishAt
          ? toLocalDateTimeInputValue(new Date(session.publishAt))
          : '',
        activity: session.activity ? {
          title: session.activity.title || session.title || '',
          type: session.activity.type || 'activity',
          checkingMethod: session.activity.checkingMethod || 'auto',
          testSuite: session.activity.testSuite || '',
          instructions: session.activity.instructions || '',
          dueAt,
        } : null,
      };
    });

    setDrafts(nextDrafts);
    setError('');
    setResultMessage('');
    setStep('review');
  };

  const updateDraft = (sessionId, field, value) => {
    setError('');
    setDrafts((current) => ({
      ...current,
      [sessionId]: { ...current[sessionId], [field]: value },
    }));
  };

  const updateActivityDraft = (sessionId, field, value) => {
    setError('');
    setDrafts((current) => ({
      ...current,
      [sessionId]: {
        ...current[sessionId],
        activity: { ...current[sessionId]?.activity, [field]: value },
      },
    }));
  };

  const handleCopy = async (publicationStatus = 'draft') => {
    if (copyInProgressRef.current || copyCompleted) return;

    if (!selectedSessions.length) {
      setError('Select at least one session to reuse.');
      return;
    }
    const sessionsToCopy = selectedSessions.map((session) => ({
      ...session,
      ...drafts[getId(session)],
    }));
    const invalidSession = sessionsToCopy.find((session) => !session.code.trim() || !session.title.trim());
    if (invalidSession) {
      setError('Session code and title are required.');
      return;
    }
    const existingTargetCodes = new Set(
      targetSessions.map((session) => session.code?.trim().toUpperCase()).filter(Boolean)
    );
    const duplicateTargetCode = sessionsToCopy.find((session) => (
      existingTargetCodes.has(session.code.trim().toUpperCase())
    ));
    if (duplicateTargetCode) {
      setError(`Session code ${duplicateTargetCode.code} already exists in ${targetBatchName || 'the selected batch'}. Change the code before copying.`);
      return;
    }
    const invalidActivity = sessionsToCopy.find((session) => session.activity && (
      !session.activity.title.trim()
      || ((session.activity.checkingMethod || 'auto') === 'auto' && !session.activity.testSuite.trim())
    ));
    if (invalidActivity) {
      setError(`Please complete the activity details for ${invalidActivity.code}.`);
      return;
    }
    if (publicationStatus === 'scheduled') {
      const invalidSchedule = sessionsToCopy.find((session) => (
        !session.publishAt
        || (session.activity?.dueAt && new Date(session.publishAt) >= new Date(session.activity.dueAt))
      ));
      if (invalidSchedule) {
        setError(`Choose an auto-publish time earlier than the due date for ${invalidSchedule.code}.`);
        return;
      }
    }
    copyInProgressRef.current = true;
    setCopying(true);
    setError('');
    setResultMessage('');
    try {
      const result = await onCopy(sessionsToCopy, publicationStatus);
      setResultMessage(result.message);
      setCopyCompleted(!result.hasFailures);
    } catch (err) {
      setError(err.message || 'Could not reuse these sessions.');
    } finally {
      copyInProgressRef.current = false;
      setCopying(false);
    }
  };

  return (
    <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header bg-kodigo-navy text-white">
            <div>
              <h5 className="modal-title fw-bold">Reuse Sessions & Activities</h5>
              <div className="small text-white-50">Copy content into {targetBatchName || 'the selected batch'}</div>
            </div>
            <button type="button" className="btn-close btn-close-white" onClick={onClose} aria-label="Close" />
          </div>

          <div className="modal-body">
            {error && <div ref={errorAlertRef} className="alert alert-danger" role="alert">{error}</div>}
            {resultMessage && <div className="alert alert-success" role="status">{resultMessage}</div>}

            <label className="form-label fw-semibold" htmlFor="reuse-source-batch">Reuse from batch</label>
            <select
              id="reuse-source-batch"
              className="form-select mb-3"
              value={sourceBatchId}
              disabled={loadingBatches || sourceBatches.length === 0 || copying || step === 'review'}
              onChange={(event) => { setSourceBatchId(event.target.value); setStep('select'); }}
            >
              {loadingBatches && <option value="">Loading batches...</option>}
              {!loadingBatches && sourceBatches.length === 0 && <option value="">No batches available</option>}
              {sourceBatches.map((batch) => (
                <option key={getId(batch)} value={getId(batch)}>
                  {batch.name}{getId(batch) === getId(targetBatchId) ? ' (Current batch)' : batch.isArchived ? ' (Archived)' : ''}
                </option>
              ))}
            </select>

            {step === 'select' ? (
              <>
                <div className="d-flex justify-content-between align-items-center border-bottom pb-2 mb-2">
                  <span className="small text-muted">
                    {loadingSessions ? 'Loading sessions...' : `${selectedIds.length} of ${sessions.length} selected`}
                  </span>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0"
                    disabled={sessions.length === 0 || loadingSessions || copying}
                    onClick={() => setSelectedIds(allSelected ? [] : sessions.map((session) => getId(session)))}
                  >
                    {allSelected ? 'Clear selection' : 'Select all'}
                  </button>
                </div>

                {loadingSessions ? (
                  <div className="text-center py-4"><span className="spinner-border spinner-border-sm text-primary" /></div>
                ) : sessions.length === 0 ? (
                  <div className="text-center text-muted py-4">No sessions found in this batch.</div>
                ) : (
                  <div className="list-group">
                    {sessions.map((session) => {
                      const id = getId(session);
                      return (
                        <label key={id} className="list-group-item d-flex align-items-start gap-3">
                          <input
                            className="form-check-input mt-1"
                            type="checkbox"
                            checked={selectedIds.includes(id)}
                            disabled={copying}
                            onChange={() => setSelectedIds((current) => (
                              current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
                            ))}
                          />
                          <span>
                            <span className="d-block fw-semibold">{session.code} {session.title}</span>
                            <span className="small text-muted">
                              {session.activity ? `Activity: ${session.activity.title || session.title}` : 'No linked activity'}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <div className="d-flex flex-column gap-3">
                <p className="small text-muted mb-0">
                  Review and change any details before copying. The selected session details are filled in for you.
                  {getId(sourceBatchId) === getId(targetBatchId) && ' Since this is the current batch, change the session code so it is unique.'}
                </p>
                {selectedSessions.map((session) => {
                  const id = getId(session);
                  const draft = drafts[id];
                  return (
                    <section key={id} className="border rounded-3 p-3">
                      <h6 className="fw-bold mb-3">Session details</h6>
                      <div className="row g-3">
                        <div className="col-md-4">
                          <label className="form-label small fw-semibold">Session Code *</label>
                          <input className="form-control form-control-sm font-monospace" value={draft.code} onChange={(event) => updateDraft(id, 'code', event.target.value)} />
                        </div>
                        <div className="col-md-8">
                          <label className="form-label small fw-semibold">Session Title *</label>
                          <input className="form-control form-control-sm" value={draft.title} onChange={(event) => updateDraft(id, 'title', event.target.value)} />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label small fw-semibold">Order *</label>
                          <input type="number" min="1" className="form-control form-control-sm" value={draft.order} onChange={(event) => updateDraft(id, 'order', event.target.value)} />
                        </div>
                        <div className="col-md-8">
                          <label className="form-label small fw-semibold">Discussed Date</label>
                          <input type="date" className="form-control form-control-sm" value={draft.discussedAt} onChange={(event) => updateDraft(id, 'discussedAt', event.target.value)} />
                        </div>
                        {session.status === 'scheduled' && (
                          <div className="col-md-6">
                            <label className="form-label small fw-semibold">Auto-publish date &amp; time</label>
                            <input type="datetime-local" className="form-control form-control-sm" value={draft.publishAt} onChange={(event) => updateDraft(id, 'publishAt', event.target.value)} />
                            <div className="form-text">The source schedule is copied. You can adjust it here.</div>
                          </div>
                        )}
                      </div>

                      {draft.activity && (
                        <>
                          <hr />
                          <h6 className="fw-bold text-primary mb-3">Linked Activity</h6>
                          <div className="row g-3">
                            <div className="col-md-8">
                              <label className="form-label small fw-semibold">Activity Title *</label>
                              <input className="form-control form-control-sm" value={draft.activity.title} onChange={(event) => updateActivityDraft(id, 'title', event.target.value)} />
                            </div>
                            <div className="col-md-4">
                              <label className="form-label small fw-semibold">Activity Type</label>
                              <select className="form-select form-select-sm" value={draft.activity.type} onChange={(event) => updateActivityDraft(id, 'type', event.target.value)}>
                                <option value="activity">Activity</option>
                                <option value="capstone">Capstone</option>
                                <option value="exam">Exam</option>
                              </select>
                            </div>
                            <div className="col-md-6">
                              <label className="form-label small fw-semibold">Checking Method</label>
                              <select className="form-select form-select-sm" value={draft.activity.checkingMethod || 'auto'} onChange={(event) => updateActivityDraft(id, 'checkingMethod', event.target.value)}>
                                <option value="auto">Auto-check</option>
                                <option value="manual">Manual checking by trainer</option>
                              </select>
                            </div>
                            <div className="col-12">
                              <label className="form-label small fw-semibold">Test Suite Path {(draft.activity.checkingMethod || 'auto') === 'auto' ? '*' : '(optional)'}</label>
                              <input className="form-control form-control-sm font-monospace" value={draft.activity.testSuite} onChange={(event) => updateActivityDraft(id, 'testSuite', event.target.value)} />
                              <div className="form-text">Only used for Auto-check.</div>
                            </div>
                            <div className="col-12">
                              <label className="form-label small fw-semibold">Instructions URL (optional)</label>
                              <input type="url" className="form-control form-control-sm" value={draft.activity.instructions} onChange={(event) => updateActivityDraft(id, 'instructions', event.target.value)} />
                              <div className="form-text">You can add or update the instructions link later.</div>
                            </div>
                            <div className="col-md-6">
                              <label className="form-label small fw-semibold">Due Date & Time</label>
                              <input type="datetime-local" className="form-control form-control-sm" value={draft.activity.dueAt} onChange={(event) => updateActivityDraft(id, 'dueAt', event.target.value)} />
                            </div>
                          </div>
                        </>
                      )}
                    </section>
                  );
                })}
              </div>
            )}

            <div className="form-text mt-3">
              New Discussed Dates default to today, activity Due Dates to 11:59 PM today, and auto-publish times to 12:01 AM. You can change these values above.
            </div>
          </div>

          <div className="modal-footer bg-light">
            <button type="button" className="btn btn-secondary btn-sm px-4" onClick={onClose} disabled={copying}>Close</button>
            {step === 'review' ? (
              <>
                <button type="button" className="btn btn-outline-secondary btn-sm px-4" onClick={() => { setStep('select'); setResultMessage(''); setCopyCompleted(false); }} disabled={copying}>Back</button>
                <button type="button" className="btn btn-outline-primary btn-sm px-4" onClick={() => handleCopy('draft')} disabled={copying || copyCompleted || selectedSessions.length === 0}>
                  {copying ? 'Saving...' : copyCompleted ? 'Copied' : 'Save as Draft'}
                </button>
                <button type="button" className="btn btn-primary btn-sm px-4" onClick={() => handleCopy('published')} disabled={copying || copyCompleted || selectedSessions.length === 0}>
                  {copying ? 'Copying...' : copyCompleted ? 'Copied' : 'Copy & Publish'}
                </button>
                {canCopySchedule && (
                  <button type="button" className="btn btn-outline-primary btn-sm px-4" onClick={() => handleCopy('scheduled')} disabled={copying || copyCompleted}>
                    {copying ? 'Scheduling...' : 'Copy with Auto-publish'}
                  </button>
                )}
              </>
            ) : (
              <button type="button" className="btn btn-primary btn-sm px-4" onClick={handleReviewDetails} disabled={copying || loadingSessions || selectedSessions.length === 0}>
                Review details
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
