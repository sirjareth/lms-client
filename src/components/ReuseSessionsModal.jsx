import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';

const getId = (value) => (value?._id || value)?.toString();

export default function ReuseSessionsModal({ targetBatchId, targetBatchName, onClose, onCopy }) {
  const [sourceBatches, setSourceBatches] = useState([]);
  const [sourceBatchId, setSourceBatchId] = useState('');
  const [sessions, setSessions] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loadingBatches, setLoadingBatches] = useState(true);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [copying, setCopying] = useState(false);
  const [error, setError] = useState('');
  const [resultMessage, setResultMessage] = useState('');

  useEffect(() => {
    let active = true;
    api.getBatches()
      .then((response) => {
        const allBatches = Array.isArray(response) ? response : response?.batches || [];
        const available = allBatches.filter((batch) => getId(batch) !== targetBatchId);
        if (!active) return;
        setSourceBatches(available);
        setSourceBatchId(getId(available[0]) || '');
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
        setSelectedIds(list.map((session) => getId(session)));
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

  const handleCopy = async () => {
    if (!selectedSessions.length) {
      setError('Select at least one session to reuse.');
      return;
    }
    setCopying(true);
    setError('');
    setResultMessage('');
    try {
      const result = await onCopy(selectedSessions);
      setResultMessage(result.message);
    } catch (err) {
      setError(err.message || 'Could not reuse these sessions.');
    } finally {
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
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {resultMessage && <div className="alert alert-success" role="status">{resultMessage}</div>}

            <label className="form-label fw-semibold" htmlFor="reuse-source-batch">Copy from batch</label>
            <select
              id="reuse-source-batch"
              className="form-select mb-3"
              value={sourceBatchId}
              disabled={loadingBatches || sourceBatches.length === 0 || copying}
              onChange={(event) => setSourceBatchId(event.target.value)}
            >
              {loadingBatches && <option value="">Loading batches...</option>}
              {!loadingBatches && sourceBatches.length === 0 && <option value="">No other batches available</option>}
              {sourceBatches.map((batch) => (
                <option key={getId(batch)} value={getId(batch)}>
                  {batch.name}{batch.isArchived ? ' (Archived)' : ''}
                </option>
              ))}
            </select>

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

            <div className="form-text mt-3">
              Session and activity content, including instructions and test suite paths, will be copied. Old discussed and due dates will be cleared.
            </div>
          </div>

          <div className="modal-footer bg-light">
            <button type="button" className="btn btn-secondary btn-sm px-4" onClick={onClose} disabled={copying}>Close</button>
            <button
              type="button"
              className="btn btn-primary btn-sm px-4"
              onClick={handleCopy}
              disabled={copying || loadingSessions || selectedSessions.length === 0}
            >
              {copying ? 'Copying...' : 'Copy selected'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
