const statusSegments = [
  { key: 'passed', label: 'Passed', color: '#16a34a' },
  { key: 'failed', label: 'Failed', color: '#dc2626' },
  { key: 'checking', label: 'Checking', color: '#d97706' },
  { key: 'manualReview', label: 'Manual checking', color: '#2563eb' },
  { key: 'checkerError', label: 'Checker issue', color: '#7c3aed' },
  { key: 'notSubmitted', label: 'Not submitted', color: '#e5e7eb' },
];

const getCount = (stats, key) => Math.max(0, Number(stats?.[key]) || 0);

export default function ActivityPerformanceChart({ sessions = [] }) {
  const publishedActivities = sessions.filter((session) => (
    session.activity && (session.status === 'published' || !session.status)
  ));

  const totals = publishedActivities.reduce((sum, session) => {
    const stats = session.stats || {};
    statusSegments.forEach(({ key }) => { sum[key] += getCount(stats, key); });
    sum.eligible += getCount(stats, 'eligible');
    sum.submitted += getCount(stats, 'submitted');
    return sum;
  }, {
    passed: 0,
    failed: 0,
    checking: 0,
    manualReview: 0,
    checkerError: 0,
    notSubmitted: 0,
    eligible: 0,
    submitted: 0,
  });

  const gradedActivities = publishedActivities.filter((session) => (
    getCount(session.stats, 'passed') + getCount(session.stats, 'failed') > 0
  ));
  const passRate = gradedActivities.length
    ? Math.round(gradedActivities.reduce((sum, session) => sum + getCount(session.stats, 'passRateNum'), 0) / gradedActivities.length)
    : null;
  const donutRadius = 72;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutOffset = passRate === null ? donutCircumference : donutCircumference * (1 - passRate / 100);

  return (
    <section className="bg-white border rounded-3 shadow-sm p-4 mb-4" aria-labelledby="activity-performance-title">
      <div className="mb-4">
        <h5 id="activity-performance-title" className="fw-bold mb-1" style={{ color: '#0f172a' }}>Activity Performance</h5>
        <div className="small text-muted">Latest result per trainee, across published activities in this batch.</div>
      </div>

      {publishedActivities.length === 0 ? (
        <div className="text-center text-muted py-4">No published activities to summarize yet.</div>
      ) : (
        <div className="row g-4 align-items-center">
          <div className="col-12">
            <div className="rounded-2 bg-light border-start border-3 border-primary px-3 py-2 small text-muted">
              <div>
                {gradedActivities.length
                  ? `Average across ${gradedActivities.length} activities with graded submissions`
                  : 'No graded activity results yet'}
              </div>
              <div>{totals.submitted} of {totals.eligible} eligible activity submissions received</div>
            </div>
          </div>

          <div className="col-lg-4 d-flex flex-column align-items-center text-center">
            <div className="position-relative" style={{ width: '210px', height: '210px' }}>
              <svg viewBox="0 0 180 180" role="img" aria-label={passRate === null ? 'No graded activity results yet' : `Overall activity pass rate: ${passRate}%`} style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                <circle cx="90" cy="90" r={donutRadius} fill="none" stroke="#e5e7eb" strokeWidth="17" />
                {passRate !== null && (
                  <circle
                    cx="90"
                    cy="90"
                    r={donutRadius}
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="17"
                    strokeLinecap="round"
                    strokeDasharray={donutCircumference}
                    strokeDashoffset={donutOffset}
                  />
                )}
              </svg>
              <div className="position-absolute top-50 start-50 translate-middle">
                <div className="fw-bold" style={{ color: '#0f172a', fontSize: '2rem', lineHeight: 1.1 }}>
                  {passRate === null ? '—' : `${passRate}%`}
                </div>
                <div className="small text-muted">Pass rate</div>
              </div>
            </div>
          </div>

          <div className="col-lg-8">
            <div className="d-flex flex-wrap gap-2 gap-lg-3 mb-3 small">
              {statusSegments.map((segment) => (
                <span key={segment.key} className="text-nowrap">
                  <span className="d-inline-block rounded-circle me-1" style={{ width: '9px', height: '9px', backgroundColor: segment.color }} />
                  {segment.label}
                </span>
              ))}
            </div>

            <div className="d-flex flex-column gap-4">
              {publishedActivities.map((session) => {
                const stats = session.stats || {};
                const eligible = getCount(stats, 'eligible');
                const sessionTitle = [session.code, session.activity.title || session.title]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <div key={session._id}>
                    <div className="d-flex justify-content-between align-items-baseline gap-2 mb-2">
                      <span className="fw-semibold text-truncate" title={sessionTitle}>{sessionTitle}</span>
                      <span className="small text-muted text-nowrap">{getCount(stats, 'submitted')} / {eligible} submitted</span>
                    </div>
                    <div className="d-flex overflow-hidden rounded-pill" role="img" aria-label={`${sessionTitle}: ${statusSegments.map(({ label, key }) => `${label} ${getCount(stats, key)}`).join(', ')}`} style={{ height: '14px', backgroundColor: '#e5e7eb' }}>
                      {statusSegments.map(({ key, label, color }) => {
                        const count = getCount(stats, key);
                        const width = eligible ? Math.min(100, (count / eligible) * 100) : 0;
                        return width > 0 ? (
                          <div key={key} title={`${label}: ${count}`} style={{ width: `${width}%`, backgroundColor: color }} />
                        ) : null;
                      })}
                    </div>
                    <div className="d-flex flex-wrap gap-2 column-gap-3 mt-2 small text-muted">
                      {statusSegments.map(({ key, label }) => (
                        <span key={key}>{label}: {getCount(stats, key)}</span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
