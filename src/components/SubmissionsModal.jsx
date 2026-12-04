import { useState, useEffect } from 'react';
import { api } from '../services/api';

export default function SubmissionsModal({ activityId, onClose }) {
  const [submissions, setSubmissions] = useState([]);
  const [activityDetails, setActivityDetails] = useState(null);
  const [loading, setLoading] = useState(true);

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
    } finally {
      setLoading(false);
    }
  };

  const handleGrade = async (submissionId, status) => {
    try {
      await api.gradeSubmissionManually(submissionId, status);
      fetchSubmissions();
    } catch (err) {
      alert('Failed to update grade');
    }
  };

  const sortedSubmissions = [...submissions].sort((a, b) => {
    const aTime = Date.parse(a.submittedAt || '') || 0;
    const bTime = Date.parse(b.submittedAt || '') || 0;
    return bTime - aTime;
  });

  const formatSubmittedAt = (submittedAt) => {
    if (!submittedAt) return '—';
    const date = new Date(submittedAt);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  };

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
            </div>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>
          <div className="modal-body">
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
                    {sortedSubmissions.map(sub => (
                      <tr key={sub._id}>
                        <td>{sub.trainee?.firstName} {sub.trainee?.lastName}</td>
                        <td>
                          {sub.githubUrl ? (
                            <a href={sub.githubUrl} target="_blank" rel="noreferrer" style={{ overflowWrap: 'anywhere' }}>{sub.githubUrl}</a>
                          ) : (
                            <span className="text-muted">No submission before due date</span>
                          )}
                        </td>
                        <td className="small text-nowrap">{formatSubmittedAt(sub.submittedAt)}</td>
                        <td className="text-capitalize">{sub.status}</td>
                        <td className="text-nowrap">
                          <div className="d-flex align-items-center gap-2 flex-nowrap">
                            <button className="btn btn-success btn-sm" onClick={() => handleGrade(sub._id, 'passed')}>Pass</button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleGrade(sub._id, 'failed')}>Fail</button>
                          </div>
                        </td>
                      </tr>
                    ))}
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
