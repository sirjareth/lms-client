import { useState, useEffect, Fragment } from 'react';
import { api } from '../services/api';

export default function SubmissionsModal({ activityId, onClose }) {
  const [submissions, setSubmissions] = useState([]);
  const [activityDetails, setActivityDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedTrainees, setExpandedTrainees] = useState({});
  const [gradingSubmissionId, setGradingSubmissionId] = useState(null);
  const [gradeError, setGradeError] = useState('');

  useEffect(() => {
    let active = true;
    const loadModalData = async () => {
      setLoading(true);
      const [submissionResult, activityResult] = await Promise.allSettled([
        api.getActivitySubmissions(activityId),
        api.getActivity(activityId),
      ]);

      if (!active) return;
      if (submissionResult.status === 'fulfilled') {
        setSubmissions(Array.isArray(submissionResult.value) ? submissionResult.value : []);
      } else {
        console.error('Could not load submissions:', submissionResult.reason);
      }
      if (activityResult.status === 'fulfilled') setActivityDetails(activityResult.value);
      setLoading(false);
    };

    loadModalData();
    return () => { active = false; };
  }, [activityId]);

  const fetchSubmissions = async () => {
    try {
      const res = await api.getActivitySubmissions(activityId);
      setSubmissions(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error(err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const handleGrade = async (submissionId, status) => {
    setGradingSubmissionId(submissionId);
    setGradeError('');
    try {
      await api.gradeSubmissionManually(submissionId, status);
      await fetchSubmissions();
    } catch (err) {
      setGradeError(err.message || 'Failed to update grade. Please try again.');
    } finally {
      setGradingSubmissionId(null);
    }
  };

  const sortedSubmissions = [...submissions].sort((a, b) => {
    const aTime = Date.parse(a.submittedAt || '') || 0;
    const bTime = Date.parse(b.submittedAt || '') || 0;
    return bTime - aTime || (Number(b.attemptNo) || 0) - (Number(a.attemptNo) || 0);
  });

  const traineeGroups = sortedSubmissions.reduce((groups, submission) => {
    const trainee = submission.trainee;
    const traineeKey = trainee?._id || trainee?.id || trainee?.email
      || `${trainee?.firstName || ''} ${trainee?.lastName || ''}`.trim()
      || submission._id;

    if (!groups.has(traineeKey)) groups.set(traineeKey, []);
    groups.get(traineeKey).push(submission);
    return groups;
  }, new Map());

  const formatSubmittedAt = (submittedAt) => {
    if (!submittedAt) return '—';
    const date = new Date(submittedAt);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  };

  const toggleTraineeHistory = (traineeKey) => {
    setExpandedTrainees((current) => ({
      ...current,
      [traineeKey]: !current[traineeKey],
    }));
  };

  const renderGitHubUrl = (submission) => submission.githubUrl ? (
    <a href={submission.githubUrl} target="_blank" rel="noreferrer" style={{ overflowWrap: 'anywhere' }}>
      {submission.githubUrl}
    </a>
  ) : (
    <span className="text-muted">No submission before due date</span>
  );

  return (
    <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-xl">
        <div className="modal-content">
          <div className="modal-header bg-kodigo-navy text-white">
            <div className="min-w-0">
              <h5 className="modal-title mb-1">Submissions</h5>
              {(activityDetails?.session || activityDetails?.title) && (
                <div className="small text-white-50 text-truncate" title={`${activityDetails.session?.code || ''} ${activityDetails.session?.title || ''}${activityDetails.title ? ` · ${activityDetails.title}` : ''}`}>
                  {[activityDetails.session?.code, activityDetails.session?.title, activityDetails.title]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              )}
              {activityDetails && (
                <div className="small text-white-50">
                  Checking method: {activityDetails.checkingMethod === 'manual' ? 'Manual review' : 'Auto-check'}
                </div>
              )}
            </div>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>
          <div className="modal-body">
            {gradeError && <div className="alert alert-danger py-2" role="alert">{gradeError}</div>}
            {loading ? <p>Loading...</p> : (
              <div className="table-responsive">
                <table className="table align-middle mb-0" style={{ minWidth: '900px', tableLayout: 'fixed' }}>
                  <colgroup>
                    <col style={{ width: '17%' }} />
                    <col style={{ width: '39%' }} />
                    <col style={{ width: '16%' }} />
                    <col style={{ width: '11%' }} />
                    <col style={{ width: '17%' }} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th>Trainee</th>
                      <th>GitHub URL</th>
                      <th>Submitted</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...traineeGroups.entries()].map(([traineeKey, attempts]) => {
                      const latest = attempts[0];
                      const history = attempts.slice(1);
                      const traineeName = `${latest.trainee?.firstName || ''} ${latest.trainee?.lastName || ''}`.trim() || 'Unknown trainee';
                      const isHistoryExpanded = Boolean(expandedTrainees[traineeKey]);
                      const isAutoChecking = latest.status === 'queued' || latest.status === 'checking';
                      const isGrading = gradingSubmissionId === latest._id;

                      return (
                        <Fragment key={traineeKey}>
                          <tr>
                            <td>
                              <div>{traineeName}</div>
                              {history.length > 0 && (
                                <button
                                  type="button"
                                  className="btn btn-link btn-sm p-0 mt-1"
                                  aria-expanded={isHistoryExpanded}
                                  onClick={() => toggleTraineeHistory(traineeKey)}
                                >
                                  {isHistoryExpanded ? 'Hide history' : `History (${history.length})`}
                                </button>
                              )}
                            </td>
                            <td>{renderGitHubUrl(latest)}</td>
                            <td className="small text-nowrap">{formatSubmittedAt(latest.submittedAt)}</td>
                            <td>{latest.status === 'pending_review' ? 'Awaiting trainer review' : latest.status}</td>
                            <td className="text-nowrap">
                              <div className="d-flex align-items-center gap-2 flex-nowrap">
                                <button
                                  className="btn btn-success btn-sm"
                                  onClick={() => handleGrade(latest._id, 'passed')}
                                  disabled={isAutoChecking || Boolean(gradingSubmissionId)}
                                  title={isAutoChecking ? 'Wait for the automatic check to finish before grading.' : 'Mark as passed'}
                                >
                                  {isGrading ? 'Saving...' : 'Pass'}
                                </button>
                                <button
                                  className="btn btn-danger btn-sm"
                                  onClick={() => handleGrade(latest._id, 'failed')}
                                  disabled={isAutoChecking || Boolean(gradingSubmissionId)}
                                  title={isAutoChecking ? 'Wait for the automatic check to finish before grading.' : 'Mark as failed'}
                                >
                                  {isGrading ? 'Saving...' : 'Fail'}
                                </button>
                              </div>
                            </td>
                          </tr>
                          {isHistoryExpanded && history.length > 0 && (
                            <tr>
                              <td colSpan={5} className="bg-light">
                                <div className="small fw-semibold mb-2">Previous submissions for {traineeName}</div>
                                <div className="table-responsive">
                                  <table className="table table-sm align-middle mb-0 bg-white">
                                    <thead>
                                      <tr>
                                        <th>Submitted</th>
                                        <th>GitHub URL</th>
                                        <th>Status</th>
                                        <th>Attempt</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {history.map((attempt) => (
                                        <tr key={attempt._id}>
                                          <td className="text-nowrap">{formatSubmittedAt(attempt.submittedAt)}</td>
                                          <td>{renderGitHubUrl(attempt)}</td>
                                          <td>{attempt.status === 'pending_review' ? 'Awaiting trainer review' : attempt.status}</td>
                                          <td>{attempt.attemptNo || '—'}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
