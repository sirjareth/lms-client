import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { parseLocalDateInputValue, toLocalDateInputValue } from '../utils/localDateTime';
import { getLastBatchStorageKey } from '../utils/adminNavigation';
import NewSessionModal from '../components/NewSessionModal';
import EditSessionModal from '../components/EditSessionModal';
import SubmissionsModal from '../components/SubmissionsModal';
import ReuseSessionsModal from '../components/ReuseSessionsModal';
import ActivityPerformanceChart from '../components/ActivityPerformanceChart';
import { SortableSessionRow } from '../components/SortableSessionRow';

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';

export default function TrainerDashboard() {
  const { user } = useAuth();
  const batchStorageKey = getLastBatchStorageKey(user);
  const [batches, setBatches] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [dashboardData, setDashboardData] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [activeDashboardTab, setActiveDashboardTab] = useState('sessions');
  const [loading, setLoading] = useState(true);
  const [showNewSessionModal, setShowNewSessionModal] = useState(false);
  const [showReuseSessionsModal, setShowReuseSessionsModal] = useState(false);
  const [reusingSessions, setReusingSessions] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [viewingSubmissions, setViewingSubmissions] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    fetchInitialData();
  }, [batchStorageKey]);

  useEffect(() => {
    const hasScheduledSessions = sessions.some((session) => session.status === 'scheduled');
    if (!hasScheduledSessions || !selectedBatchId) return undefined;

    const interval = setInterval(() => fetchBatchDetails(selectedBatchId), 15_000);
    return () => clearInterval(interval);
  }, [sessions, selectedBatchId]);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const batchesRes = await api.getBatches();
      const list = (Array.isArray(batchesRes) ? batchesRes : batchesRes.batches || [])
        .filter((batch) => batch.isArchived !== true);
      setBatches(list);

      if (list.length > 0) {
        const lastBatchId = window.localStorage.getItem(batchStorageKey);
        const lastBatch = list.find((batch) => batch._id.toString() === lastBatchId);
        const selectedBatch = lastBatch || list[0];
        const selectedId = selectedBatch._id.toString();
        setSelectedBatchId(selectedId);
        window.localStorage.setItem(batchStorageKey, selectedId);
        await fetchBatchDetails(selectedId);
      } else {
        setSelectedBatchId('');
        window.localStorage.removeItem(batchStorageKey);
        setDashboardData(null);
        setSessions([]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBatchDetails = async (batchId) => {
    if (!batchId) return;
    try {
      const res = await api.getTrainerDashboardData(batchId);
      setDashboardData(res);
      // The API returns each item as { session, activity, stats }, while the
      // row component expects the session fields at the top level.
      setSessions((res.sessionStats || []).map(({ session, activity, ...stats }) => ({
        ...session,
        ...stats,
        activity: activity ? { ...activity, _id: activity._id || activity.id } : null,
      })));

    } catch (err) {
      console.error(err);
    }
  };

  const handleBatchSelect = (e) => {
    const batchId = e.target.value;
    setSelectedBatchId(batchId);
    if (batchId) window.localStorage.setItem(batchStorageKey, batchId);
    fetchBatchDetails(batchId);
  };

  const handlePublishSession = async (session) => {
    try {
      await api.publishSession(session._id);
      await fetchBatchDetails(selectedBatchId);
    } catch (err) {
      console.error('Failed to publish session:', err);
      window.alert(err.message || 'Could not publish session.');
    }
  };

  const handleReuseSessions = async (sourceSessions, publicationStatus = 'draft') => {
    setReusingSessions(true);
    const existingCodes = new Set(sessions.map((session) => session.code?.trim().toUpperCase()).filter(Boolean));
    let nextOrder = sessions.reduce((highest, session) => Math.max(highest, Number(session.order) || 0), 0) + 1;
    let copiedSessions = 0;
    let copiedActivities = 0;
    let skipped = 0;
    const failures = [];

    try {
      for (const source of sourceSessions) {
        const code = source.code?.trim().toUpperCase();
        if (code && existingCodes.has(code)) {
          skipped += 1;
          continue;
        }

        let newSession;
        try {
          const sessionResponse = await api.createSession({
            batch: selectedBatchId,
            code: code || 'PRJ',
            title: source.title,
            order: Number(source.order) || nextOrder,
            discussedAt: parseLocalDateInputValue(source.discussedAt || toLocalDateInputValue()),
            status: publicationStatus,
            publishAt: publicationStatus === 'scheduled' ? new Date(source.publishAt) : undefined,
          });
          newSession = sessionResponse.session || sessionResponse;
          if (!newSession?._id) throw new Error('The new session was not returned by the server.');
        } catch (err) {
          failures.push(`${source.code || source.title} session: ${err.message || 'copy failed'}`);
          continue;
        }

        copiedSessions += 1;
        nextOrder = Math.max(nextOrder + 1, (Number(source.order) || 0) + 1);
        if (code) existingCodes.add(code);

        if (source.activity) {
          try {
            await api.createActivity({
              session: newSession._id,
              title: source.activity.title || source.title,
              type: source.activity.type || 'activity',
              checkingMethod: source.activity.checkingMethod || 'auto',
              instructions: source.activity.instructions || '',
              testSuite: source.activity.testSuite || '',
              dueAt: source.activity.dueAt ? new Date(source.activity.dueAt) : undefined,
            });
            copiedActivities += 1;
          } catch (err) {
            failures.push(`${source.code || source.title} activity: ${err.message || 'copy failed'}`);
          }
        }
      }

      await fetchBatchDetails(selectedBatchId);
      const action = publicationStatus === 'draft' ? 'Saved' : publicationStatus === 'scheduled' ? 'Copied with auto-publish' : 'Copied and published';
      const parts = [`${action} ${copiedSessions} session${copiedSessions === 1 ? '' : 's'} and ${copiedActivities} linked activit${copiedActivities === 1 ? 'y' : 'ies'}${publicationStatus === 'draft' ? ' as drafts' : ''}.`];
      if (skipped) parts.push(`Skipped ${skipped} duplicate session code${skipped === 1 ? '' : 's'}.`);
      if (failures.length) parts.push(`Could not copy ${failures.length}: ${failures.join('; ')}`);
      return { message: parts.join(' '), hasFailures: failures.length > 0 };
    } finally {
      setReusingSessions(false);
    }
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const activeIdStr = active.id.toString();
      const overIdStr = over.id.toString();

      setSessions((items) => {
        const oldIndex = items.findIndex((item) => item._id.toString() === activeIdStr);
        const newIndex = items.findIndex((item) => item._id.toString() === overIdStr);

        if (oldIndex === -1 || newIndex === -1) return items;

        const newItems = arrayMove(items, oldIndex, newIndex);

        // Update Backend
        const sessionIds = newItems.map((item) => item._id);
        api.reorderSessions(selectedBatchId, sessionIds)
          .then(() => console.log("Reorder saved successfully"))
          .catch((err) => {
             console.error("Failed to reorder:", err);
             fetchBatchDetails(selectedBatchId); // Revert
          });

        return [...newItems];
      });
    }
  };

  if (loading) return <div className="p-5 text-center"><div className="spinner-border text-primary"></div></div>;

  return (
    <div className="p-4" style={{ backgroundColor: '#f8fafc', minHeight: '100vh' }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-0" style={{ color: '#0f172a' }}>Sessions Overview</h3>
          <div className="d-flex align-items-center gap-2 mt-2">
            <span className="small fw-bold text-muted text-uppercase">Select a Class:</span>
            <select
              className="form-select form-select-sm w-auto"
              value={selectedBatchId}
              onChange={handleBatchSelect}
              disabled={batches.length === 0}
            >
              {batches.length === 0 && <option value="">No active batches</option>}
              {batches.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
            </select>
          </div>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button
            className="btn btn-outline-primary px-3 fw-semibold shadow-sm"
            disabled={!selectedBatchId || reusingSessions}
            onClick={() => setShowReuseSessionsModal(true)}
          >
            <i className="bi bi-copy me-1"></i> Reuse Sessions & Activities
          </button>
          <button
            className="btn btn-primary px-4 fw-semibold shadow-sm"
            style={{ backgroundColor: '#2563eb', borderColor: '#2563eb' }}
            disabled={batches.length === 0}
            title={batches.length === 0 ? 'Create an active batch before adding sessions.' : undefined}
            onClick={() => setShowNewSessionModal(true)}
          >
            <i className="bi bi-plus-lg me-1"></i> New Session & Activity
          </button>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-md-3">
          <div className="bg-white p-4 rounded-3 border shadow-sm">
            <h2 className="fw-bold mb-1" style={{ color: '#0f172a' }}>
              {dashboardData?.summary?.totalStudents || 0}
            </h2>
            <div className="text-muted small">Students</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="bg-white p-4 rounded-3 border shadow-sm">
            <h2 className="fw-bold mb-1" style={{ color: '#d97706' }}>
              {dashboardData?.summary?.checkingNow || 0}
            </h2>
            <div className="text-muted small">Checking now</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="bg-white p-4 rounded-3 border shadow-sm">
            <h2 className="fw-bold mb-1" style={{ color: '#dc2626' }}>
              {dashboardData?.summary?.failedAttemptsTotal || 0}
            </h2>
            <div className="text-muted small">Failed attempts</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="bg-white p-4 rounded-3 border shadow-sm">
            <h2 className="fw-bold mb-1" style={{ color: '#16a34a' }}>
              {dashboardData?.summary?.avgPassRateBatch || 0}%
            </h2>
            <div className="text-muted small">Avg pass rate</div>
          </div>
        </div>
      </div>

      <ul className="nav nav-tabs mb-3" role="tablist" aria-label="Trainer dashboard views">
        <li className="nav-item" role="presentation">
          <button
            type="button"
            className={`nav-link ${activeDashboardTab === 'sessions' ? 'active' : ''}`}
            role="tab"
            aria-selected={activeDashboardTab === 'sessions'}
            onClick={() => setActiveDashboardTab('sessions')}
          >
            Sessions & Activities
          </button>
        </li>
        <li className="nav-item" role="presentation">
          <button
            type="button"
            className={`nav-link ${activeDashboardTab === 'performance' ? 'active' : ''}`}
            role="tab"
            aria-selected={activeDashboardTab === 'performance'}
            onClick={() => setActiveDashboardTab('performance')}
          >
            Activity Performance
          </button>
        </li>
      </ul>

      {activeDashboardTab === 'performance' ? (
        <ActivityPerformanceChart sessions={sessions} />
      ) : (
        <>
          <div className="bg-kodigo-navy text-white p-3 rounded-top d-flex justify-content-between align-items-center mb-0">
            <h6 className="mb-0 fw-bold">Sessions & Activities</h6>
          </div>

          <div className="bg-white border rounded-bottom border-top-0 mb-4 overflow-hidden">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <div className="table-light border-bottom d-flex align-items-center p-3 small text-muted text-uppercase fw-bold">
                <div className="px-2" style={{ flex: '2.5', minWidth: 0 }}>Session / Activity</div>
                <div style={{ flex: '0.75' }}>Submitted</div>
                <div style={{ flex: '0.75' }}>Passed</div>
                <div style={{ flex: '0.75' }}>Failed</div>
                <div style={{ flex: '1.15' }}>Pass rate</div>
                <div className="text-end px-2" style={{ flex: '2.4', minWidth: '280px' }}>Actions</div>
              </div>

              {sessions.length === 0 ? (
                <div className="p-5 text-center text-muted">
                  {batches.length === 0 ? 'No active batches are available.' : 'No sessions for this batch.'}
                </div>
              ) : (
                <SortableContext
                  items={sessions.map((session) => session._id.toString())}
                  strategy={verticalListSortingStrategy}
                >
                  {sessions.map((session) => (
                    <SortableSessionRow
                      key={session._id}
                      session={session}
                      onEdit={setEditingSession}
                      onViewSubmissions={setViewingSubmissions}
                      onPublish={handlePublishSession}
                    />
                  ))}
                </SortableContext>
              )}
            </DndContext>
          </div>
        </>
      )}

      {showNewSessionModal && (
        <NewSessionModal
          batchId={selectedBatchId}
          onClose={() => setShowNewSessionModal(false)}
          onSuccess={() => {
            setShowNewSessionModal(false);
            fetchBatchDetails(selectedBatchId);
          }}
        />
      )}

      {showReuseSessionsModal && (
        <ReuseSessionsModal
          targetBatchId={selectedBatchId}
          targetBatchName={batches.find((batch) => batch._id === selectedBatchId)?.name}
          targetSessions={sessions}
          onClose={() => setShowReuseSessionsModal(false)}
          onCopy={handleReuseSessions}
        />
      )}

      {editingSession && (
        <EditSessionModal
          session={editingSession}
          onClose={() => setEditingSession(null)}
          onSuccess={() => {
            setEditingSession(null);
            fetchBatchDetails(selectedBatchId);
          }}
        />
      )}

      {viewingSubmissions && (
        <SubmissionsModal
          activityId={viewingSubmissions}
          onClose={() => setViewingSubmissions(null)}
        />
      )}
    </div>
  );
}
