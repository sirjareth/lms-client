import { useState, useEffect } from 'react';
import { api } from '../services/api';

export default function SubmissionsModal({ activityId, onClose }) {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSubmissions();
  }, [activityId]);

  const fetchSubmissions = async () => {
    setLoading(true);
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

  return (
    <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-xl">
        <div className="modal-content">
          <div className="modal-header bg-kodigo-navy text-white">
            <h5 className="modal-title">Submissions</h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>
          <div className="modal-body">
            {loading ? <p>Loading...</p> : (
              <div className="table-responsive">
                <table className="table align-middle mb-0" style={{ minWidth: '720px', tableLayout: 'fixed' }}>
                  <colgroup>
                    <col style={{ width: '17%' }} />
                    <col style={{ width: '53%' }} />
                    <col style={{ width: '12%' }} />
                    <col style={{ width: '18%' }} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th>Trainee</th>
                      <th>GitHub URL</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map(sub => (
                      <tr key={sub._id}>
                        <td>{sub.trainee?.firstName} {sub.trainee?.lastName}</td>
                        <td>
                          {sub.githubUrl ? (
                            <a href={sub.githubUrl} target="_blank" rel="noreferrer" style={{ overflowWrap: 'anywhere' }}>{sub.githubUrl}</a>
                          ) : (
                            <span className="text-muted">No submission before due date</span>
                          )}
                        </td>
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
