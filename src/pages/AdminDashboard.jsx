import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getLastBatchStorageKey } from '../utils/adminNavigation';

const getId = (value) => (value?._id || value)?.toString();
const getUserName = (user) => user?.name || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email || 'Unknown user';

export default function AdminDashboard() {
  const { user } = useAuth();
  const batchStorageKey = getLastBatchStorageKey(user);
  const [users, setUsers] = useState([]);
  const [batches, setBatches] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [manualEmail, setManualEmail] = useState('');
  const [enrollmentMode, setEnrollmentMode] = useState('existing');
  const [showCreateBatch, setShowCreateBatch] = useState(false);
  const [editingBatch, setEditingBatch] = useState(false);
  const [batchForm, setBatchForm] = useState({ name: '', mode: 'Online', startDate: '', endDate: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creatingBatch, setCreatingBatch] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [usersRes, batchesRes, enrollmentsRes] = await Promise.all([
        api.getAllUsers(),
        api.getBatches(),
        api.getAllEnrollments(),
      ]);
      setError('');
      const availableBatches = (Array.isArray(batchesRes) ? batchesRes : batchesRes?.batches || [])
        .filter((batch) => batch.isArchived !== true);
      setUsers(Array.isArray(usersRes) ? usersRes : usersRes?.users || []);
      setBatches(availableBatches);
      setEnrollments(Array.isArray(enrollmentsRes) ? enrollmentsRes : enrollmentsRes?.enrollments || []);
      const storedBatchId = window.localStorage.getItem(batchStorageKey);
      const storedBatch = availableBatches.find((batch) => getId(batch) === storedBatchId);
      const nextBatchId = getId(storedBatch || availableBatches[0]) || '';
      setSelectedBatchId(nextBatchId);
      if (nextBatchId) window.localStorage.setItem(batchStorageKey, nextBatchId);
      else window.localStorage.removeItem(batchStorageKey);
    } catch (err) {
      setError(err.message || 'Could not load enrollment data.');
    } finally {
      setLoading(false);
    }
  }, [batchStorageKey]);

  useEffect(() => {
    Promise.resolve().then(loadData);
  }, [loadData]);

  const batchEnrollments = useMemo(
    () => enrollments.filter((enrollment) => getId(enrollment.batch) === selectedBatchId),
    [enrollments, selectedBatchId]
  );
  const activeRoster = batchEnrollments.filter((enrollment) => enrollment.status === 'active');
  const inactiveRoster = enrollments.filter((enrollment) => enrollment.status === 'dropped');
  const inactiveGroups = inactiveRoster.reduce((groups, enrollment) => {
    const batchId = getId(enrollment.batch) || 'unavailable';
    if (!groups[batchId]) {
      groups[batchId] = {
        batchName: enrollment.batch?.name || 'Batch unavailable',
        enrollments: [],
      };
    }
    groups[batchId].enrollments.push(enrollment);
    return groups;
  }, {});
  const sortedInactiveRoster = [...inactiveRoster].sort((first, second) => (
    (first.batch?.name || 'Batch unavailable').localeCompare(second.batch?.name || 'Batch unavailable')
    || (getId(first.batch) || 'unavailable').localeCompare(getId(second.batch) || 'unavailable')
  ));
  const activeEnrollmentByUser = new Map(
    enrollments
      .filter((enrollment) => enrollment.status === 'active')
      .map((enrollment) => [getId(enrollment.user), enrollment])
  );
  const candidates = users
    .filter((user) => !user.isAdmin && user.isActive !== false)
    .map((user) => {
      const batchEnrollment = batchEnrollments.find((enrollment) => getId(enrollment.user) === getId(user));
      const otherActiveEnrollment = activeEnrollmentByUser.get(getId(user));
      return { user, batchEnrollment, otherActiveEnrollment };
    })
    .filter(({ batchEnrollment, otherActiveEnrollment }) => (
      batchEnrollment?.status !== 'active'
      && (!otherActiveEnrollment || getId(otherActiveEnrollment.batch) === selectedBatchId)
    ));

  const handleEnrollment = async (event) => {
    event.preventDefault();
    if (!selectedBatchId || (enrollmentMode === 'existing' && !selectedUserId) || (enrollmentMode === 'email' && !manualEmail.trim())) return;

    setSaving(true);
    setError('');
    setNotice('');
    try {
      let response;
      if (enrollmentMode === 'email') {
        const pastedEmails = manualEmail
          .split(/[\s,;]+/)
          .map((email) => email.trim().toLowerCase())
          .filter(Boolean);
        const emails = [...new Set(pastedEmails)];
        const duplicateCount = pastedEmails.length - emails.length;
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const invalidEmails = emails.filter((email) => !emailPattern.test(email));
        const validEmails = emails.filter((email) => emailPattern.test(email));

        if (!validEmails.length) {
          setError('Walang valid na email address sa listahan. Paghiwalayin ang emails gamit ang spaces, commas, o bagong linya.');
          return;
        }

        let enrolledCount = 0;
        let alreadyEnrolledCount = 0;
        const failedEmails = invalidEmails.map((email) => `${email}: invalid email format`);

        // The current backend accepts one email per request, so submit each
        // address independently and keep going if one entry fails.
        for (const email of validEmails) {
          try {
            const result = await api.enrollByEmail(email, selectedBatchId);
            if (/already enrolled/i.test(result.message || '')) alreadyEnrolledCount += 1;
            else enrolledCount += 1;
          } catch (err) {
            failedEmails.push(`${email}: ${err.message || 'enrollment failed'}`);
          }
        }

        await loadData();
        setManualEmail('');
        setSelectedUserId('');
        setNotice(
          `Bulk enrollment complete: ${enrolledCount} enrolled, ${alreadyEnrolledCount} already enrolled${duplicateCount ? `, ${duplicateCount} duplicate email(s) ignored` : ''}.`
        );
        if (failedEmails.length) {
          setError(`Hindi na-enroll ang ${failedEmails.length} email(s): ${failedEmails.join('; ')}`);
        }
        return;
      } else {
        const existing = batchEnrollments.find((enrollment) => getId(enrollment.user) === selectedUserId);
        response = existing
          ? await api.updateEnrollmentStatus(existing._id, 'active')
          : await api.createEnrollment(selectedUserId, selectedBatchId);
      }
      setNotice(response.message || 'Trainee enrolled successfully.');
      setSelectedUserId('');
      setManualEmail('');
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not enroll trainee.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveEnrollment = async (enrollment) => {
    const traineeName = getUserName(enrollment.user);
    if (!window.confirm(`Remove ${traineeName} from this batch? Their enrollment history will be kept.`)) return;

    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api.updateEnrollmentStatus(enrollment._id, 'dropped');
      setNotice(`${traineeName} was removed from this batch. Enrollment history was retained.`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not remove trainee from this batch.');
    } finally {
      setSaving(false);
    }
  };

  const handleReactivateEnrollment = async (enrollment) => {
    const traineeName = getUserName(enrollment.user);
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api.updateEnrollmentStatus(enrollment._id, 'active');
      setNotice(`${traineeName} was reactivated in this batch.`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not reactivate trainee.');
    } finally {
      setSaving(false);
    }
  };

  const inactiveEnrollmentSection = (
    <section className="bg-white border rounded-3 shadow-sm overflow-hidden mt-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 p-3 border-bottom">
        <div>
          <h5 className="fw-bold mb-1">Inactive enrollments</h5>
          <div className="small text-muted">Inactive trainees are grouped by batch. Auto-unenrollments show the 72-hour inactivity reason.</div>
        </div>
        <span className="badge text-bg-secondary">{inactiveRoster.length} inactive</span>
      </div>
      {!inactiveRoster.length ? (
        <div className="p-4 text-center text-muted">Walang inactive enrollment sa system.</div>
      ) : (
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th className="ps-3">Trainee</th>
                <th>Email</th>
                <th>Reason</th>
                <th>Last activity</th>
                <th>Unenrolled</th>
                <th className="text-end pe-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {sortedInactiveRoster.map((enrollment, index) => {
                const archivedBatch = enrollment.batch?.isArchived === true;
                const batchId = getId(enrollment.batch) || 'unavailable';
                const batchName = inactiveGroups[batchId].batchName;
                const previousBatch = sortedInactiveRoster[index - 1];
                const previousBatchId = getId(previousBatch?.batch) || 'unavailable';
                return (
                  <Fragment key={enrollment._id}>
                    {batchId !== previousBatchId && (
                      <tr className="table-secondary">
                        <th className="ps-3" colSpan="6">
                          {batchName}
                          <span className="badge text-bg-secondary ms-2">{inactiveGroups[batchId].enrollments.length} inactive</span>
                        </th>
                      </tr>
                    )}
                  <tr>
                    <td className="ps-3 fw-semibold">{getUserName(enrollment.user)}</td>
                    <td>{enrollment.user?.email || '—'}</td>
                    <td>
                      {enrollment.dropReason === 'inactivity' ? (
                        <span className="badge text-bg-warning">72-hour inactivity</span>
                      ) : enrollment.dropReason === 'manual' ? (
                        <span className="badge text-bg-light border text-dark">Manually removed</span>
                      ) : (
                        <span className="badge text-bg-secondary">Reason not recorded</span>
                      )}
                    </td>
                    <td>{enrollment.lastActivityAt ? new Date(enrollment.lastActivityAt).toLocaleString() : '—'}</td>
                    <td>{enrollment.droppedAt ? new Date(enrollment.droppedAt).toLocaleString() : '—'}</td>
                    <td className="text-end pe-3">
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        disabled={saving || archivedBatch}
                        title={archivedBatch ? 'Unarchive the batch before reactivating this trainee.' : 'Reactivate trainee enrollment'}
                        onClick={() => handleReactivateEnrollment(enrollment)}
                      >
                        {archivedBatch ? 'Batch archived' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );

  const handleCreateBatch = async (event) => {
    event.preventDefault();
    if (!batchForm.name.trim() || !batchForm.startDate || !batchForm.endDate) return;
    if (batchForm.endDate < batchForm.startDate) {
      setError('End date must be on or after the start date.');
      return;
    }

    setCreatingBatch(true);
    setError('');
    setNotice('');
    try {
      const batchData = {
        name: batchForm.name.trim(),
        programTitle: 'Java',
        mode: batchForm.mode,
        startDate: batchForm.startDate,
        endDate: batchForm.endDate,
      };
      const response = editingBatch
        ? await api.updateBatch(selectedBatchId, batchData)
        : await api.createBatch(batchData);
      await loadData();
      if (!editingBatch && response.batch?._id) {
        const newBatchId = getId(response.batch);
        setSelectedBatchId(newBatchId);
        window.localStorage.setItem(batchStorageKey, newBatchId);
      }
      setBatchForm({ name: '', mode: 'Online', startDate: '', endDate: '' });
      setShowCreateBatch(false);
      setEditingBatch(false);
      setNotice(response.message || (editingBatch ? 'Batch updated successfully.' : 'Batch created successfully.'));
    } catch (err) {
      setError(err.message || 'Could not create batch.');
    } finally {
      setCreatingBatch(false);
    }
  };

  const handleEditBatch = () => {
    const batch = batches.find((item) => getId(item) === selectedBatchId);
    if (!batch) return;
    setBatchForm({
      name: batch.name || '',
      mode: batch.mode || 'Online',
      startDate: batch.startDate ? new Date(batch.startDate).toISOString().slice(0, 10) : '',
      endDate: batch.endDate ? new Date(batch.endDate).toISOString().slice(0, 10) : '',
    });
    setEditingBatch(true);
    setShowCreateBatch(true);
    setError('');
    setNotice('');
  };

  const handleArchiveBatch = async () => {
    const batch = batches.find((item) => getId(item) === selectedBatchId);
    if (!batch) return;
    if (!window.confirm(`Archive ${batch.name}? It will be removed from active batch lists and trainee dashboards. Enrollment history will be kept.`)) return;

    setCreatingBatch(true);
    setError('');
    setNotice('');
    try {
      const response = await api.archiveBatch(selectedBatchId);
      setShowCreateBatch(false);
      setEditingBatch(false);
      await loadData();
      setNotice(response.message || `${batch.name} archived successfully.`);
    } catch (err) {
      setError(err.message || 'Could not archive batch.');
    } finally {
      setCreatingBatch(false);
    }
  };

  if (loading) {
    return <div className="p-5 text-center"><div className="spinner-border text-primary" role="status"><span className="visually-hidden">Loading</span></div></div>;
  }

  return (
    <main className="p-4" style={{ backgroundColor: '#f8fafc', minHeight: '100vh' }}>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h2 className="fw-bold mb-1" style={{ color: '#0f172a' }}>Enrollment management</h2>
          <p className="text-muted mb-0">Assign trainees to the correct active batch and review its roster.</p>
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setShowCreateBatch((show) => !show);
              setEditingBatch(false);
              setBatchForm({ name: '', mode: 'Online', startDate: '', endDate: '' });
              setError('');
            }}
          >
            <i className="bi bi-plus-lg me-1" /> Create batch
          </button>
          <label htmlFor="admin-batch" className="small fw-semibold text-muted">Active batch</label>
          <select
            id="admin-batch"
            className="form-select form-select-sm"
            value={selectedBatchId}
            onChange={(event) => {
              const batchId = event.target.value;
              setSelectedBatchId(batchId);
              if (batchId) window.localStorage.setItem(batchStorageKey, batchId);
              setSelectedUserId('');
              setNotice('');
            }}
            style={{ minWidth: '190px' }}
            disabled={!batches.length}
          >
            {batches.length ? batches.map((batch) => (
              <option key={batch._id} value={batch._id}>{batch.name}</option>
            )) : <option value="">No active batches</option>}
          </select>
          <button type="button" className="btn btn-outline-primary btn-sm" onClick={handleEditBatch} disabled={!selectedBatchId || creatingBatch}>
            <i className="bi bi-pencil me-1" /> Edit
          </button>
          <button type="button" className="btn btn-outline-danger btn-sm" onClick={handleArchiveBatch} disabled={!selectedBatchId || creatingBatch}>
            <i className="bi bi-archive me-1" /> Archive
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}

      {showCreateBatch && (
        <form className="bg-white border rounded-3 shadow-sm p-4 mb-4" onSubmit={handleCreateBatch}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold mb-0">{editingBatch ? 'Edit batch' : 'Create a batch'}</h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={() => { setShowCreateBatch(false); setEditingBatch(false); }} />
          </div>
          <div className="row g-3 align-items-end">
            <div className="col-md-4">
              <label htmlFor="new-batch-name" className="form-label">Batch name</label>
              <input
                id="new-batch-name"
                className="form-control"
                value={batchForm.name}
                onChange={(event) => setBatchForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="e.g. Batch 2"
                required
              />
            </div>
            <div className="col-md-2">
              <label htmlFor="new-batch-mode" className="form-label">Class mode</label>
              <select
                id="new-batch-mode"
                className="form-select"
                value={batchForm.mode}
                onChange={(event) => setBatchForm((current) => ({ ...current, mode: event.target.value }))}
                required
              >
                <option>Online</option>
                <option>Face-to-face</option>
                <option>Hybrid</option>
              </select>
            </div>
            <div className="col-md-2">
              <label htmlFor="new-batch-start" className="form-label">Start date</label>
              <input
                id="new-batch-start"
                type="date"
                className="form-control"
                value={batchForm.startDate}
                onChange={(event) => setBatchForm((current) => ({ ...current, startDate: event.target.value }))}
                required
              />
            </div>
            <div className="col-md-2">
              <label htmlFor="new-batch-end" className="form-label">End date</label>
              <input
                id="new-batch-end"
                type="date"
                className="form-control"
                value={batchForm.endDate}
                min={batchForm.startDate || undefined}
                onChange={(event) => setBatchForm((current) => ({ ...current, endDate: event.target.value }))}
                required
              />
            </div>
            <div className="col-md-2 d-grid">
              <button className="btn btn-primary" type="submit" disabled={creatingBatch}>
                {creatingBatch ? 'Saving…' : editingBatch ? 'Save changes' : 'Create batch'}
              </button>
            </div>
          </div>
          <div className="form-text mt-2">New batches are created for the Java program and appear in the batch selector.</div>
        </form>
      )}

      {!batches.length ? (
        <div className="alert alert-info">Walang active batch na mapag-e-enroll-an. Gumawa o mag-unarchive muna ng batch.</div>
      ) : (
        <>
          <section className="row g-3 mb-4">
            <div className="col-md-4">
              <div className="bg-white border rounded-3 shadow-sm p-4 h-100">
                <div className="fs-2 fw-bold text-primary">{activeRoster.length}</div>
                <div className="small text-muted">Trainees in this batch</div>
              </div>
            </div>
            <div className="col-md-8">
              <form className="bg-white border rounded-3 shadow-sm p-4 h-100" onSubmit={handleEnrollment}>
                <h5 className="fw-bold mb-3">Enroll a trainee</h5>
                <div className="btn-group btn-group-sm mb-3" role="group" aria-label="Enrollment method">
                  <button
                    className={`btn ${enrollmentMode === 'existing' ? 'btn-primary' : 'btn-outline-primary'}`}
                    type="button"
                    onClick={() => setEnrollmentMode('existing')}
                  >
                    Existing account
                  </button>
                  <button
                    className={`btn ${enrollmentMode === 'email' ? 'btn-primary' : 'btn-outline-primary'}`}
                    type="button"
                    onClick={() => setEnrollmentMode('email')}
                  >
                    Paste emails
                  </button>
                </div>
                <div className="d-flex flex-wrap gap-2">
                  {enrollmentMode === 'existing' ? (
                    <select
                      className="form-select flex-grow-1"
                      aria-label="Choose a trainee to enroll"
                      value={selectedUserId}
                      onChange={(event) => setSelectedUserId(event.target.value)}
                      required
                      disabled={!candidates.length}
                    >
                      <option value="">{candidates.length ? 'Select a trainee' : 'No eligible trainees to enroll'}</option>
                      {candidates.map(({ user, batchEnrollment }) => (
                        <option key={user._id} value={user._id}>
                          {getUserName(user)}
                          {batchEnrollment ? ' (reactivate enrollment)' : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <textarea
                      rows="3"
                      className="form-control flex-grow-1"
                      aria-label="Paste trainee email addresses"
                      placeholder={'Paste emails, separated by spaces, commas, or new lines\ntrainee1@example.com trainee2@example.com'}
                      value={manualEmail}
                      onChange={(event) => setManualEmail(event.target.value)}
                    />
                  )}
                  <button
                    className="btn btn-primary px-4"
                    type="submit"
                    disabled={saving || (enrollmentMode === 'existing' ? !selectedUserId : !manualEmail.trim())}
                  >
                    {saving ? 'Saving…' : enrollmentMode === 'email' ? 'Enroll trainees' : 'Enroll trainee'}
                  </button>
                </div>
                <div className="form-text mt-2">
                  {enrollmentMode === 'existing'
                    ? 'Users already active in another batch are excluded to prevent conflicting assignments.'
                    : 'Paste one or more emails. Separate them with spaces, commas, or new lines. New accounts will be prepared for Google sign-in; duplicate emails are ignored.'}
                </div>
              </form>
            </div>
          </section>

          <section className="bg-white border rounded-3 shadow-sm overflow-hidden">
            <div className="d-flex justify-content-between align-items-center p-3 border-bottom">
              <h5 className="fw-bold mb-0">{batches.find((batch) => getId(batch) === selectedBatchId)?.name || 'Batch'} roster</h5>
              <span className="badge text-bg-primary">{activeRoster.length} active</span>
            </div>
            {!activeRoster.length ? (
              <div className="p-5 text-center text-muted">Wala pang enrolled na trainee sa batch na ito.</div>
            ) : (
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead className="table-light">
                    <tr><th className="ps-3">Trainee</th><th>Email</th><th>Enrolled</th><th className="text-end pe-3">Actions</th></tr>
                  </thead>
                  <tbody>
                    {activeRoster.map((enrollment) => (
                      <tr key={enrollment._id}>
                        <td className="ps-3 fw-semibold">{getUserName(enrollment.user)}</td>
                        <td>{enrollment.user?.email || '—'}</td>
                        <td>{enrollment.enrolledAt ? new Date(enrollment.enrolledAt).toLocaleDateString() : '—'}</td>
                        <td className="text-end pe-3">
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            disabled={saving}
                            onClick={() => handleRemoveEnrollment(enrollment)}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

        </>
      )}
      {inactiveEnrollmentSection}
    </main>
  );
}
