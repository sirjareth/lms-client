import { useEffect, useState } from 'react';
import { api } from '../services/api';

const stripAnsi = (value = '') => value.replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '');

function cleanTestDetails(details = '') {
  const text = stripAnsi(details).replace(/\r/g, '');
  const failureLine = text.match(/(?:Failure|Error):\s*([^\n]+)/i)?.[1];
  const firstUsefulLine = failureLine || text.split('\n').find((line) => (
    line.trim()
    && !/^\s*(at\s|org\.(?:junit|opentest4j)|java\.|sun\.)/i.test(line)
  ));

  return (firstUsefulLine || 'This check did not pass.')
    .split(/\s*==>\s*/)[0]
    .trim();
}

function getFailureInfo(result) {
  const log = stripAnsi(result?.outputLog || '');
  const failedTestDetails = (result?.tests || [])
    .filter((test) => !test.passed)
    .map((test) => test.details || '')
    .join('\n');
  const diagnostic = `${log}\n${failedTestDetails}`;
  const lower = diagnostic.toLowerCase();

  if (result?.errorType === 'late') {
    return {
      kind: 'student',
      title: 'Missed the due date',
      message: 'No activity was submitted before the due date. You can still submit it for checking.',
      nextStep: '',
    };
  }

  const missingActivityMatch = diagnostic.match(
    /Required activity class not found:\s*([A-Za-z_$][\w$]*)\.\s*Expected package:\s*([A-Za-z_$][\w$.]*)/i
  );
  if (missingActivityMatch) {
    const [, className, packageName] = missingActivityMatch;
    return {
      kind: 'student',
      title: 'Required activity class or package not found',
      message: `The checker could not find ${className} in package ${packageName}.`,
      nextStep: `Check that your file is named ${className}.java, declares package ${packageName}, and contains public class ${className}.`,
    };
  }

  if (result?.errorType === 'clone_failed' || /repository not found|could not read from remote repository|failed to clone/i.test(diagnostic)) {
    return {
      kind: 'student',
      title: 'Repository could not be accessed',
      message: 'CodeGo could not open this GitHub repository.',
      nextStep: 'Check that the submitted URL points to the repository and that the repository is public or accessible to the checker.',
    };
  }

  if (/mvn: not found|mvn is not recognized|no tests matching pattern|checker stopped unexpectedly|internal checker error|could not resolve dependencies|econnreset|enotfound|ehostunreach|socket hang up/i.test(diagnostic)
    || result?.errorType === 'error') {
    return {
      kind: 'system',
      title: 'Auto-checker could not complete',
      message: 'This may be a CodeGo server or checker issue, not a problem with your code.',
      nextStep: 'Please try again later. If it happens again, let your trainer know.',
    };
  }

  if (result?.errorType === 'timeout') {
    return {
      kind: 'system',
      title: 'The check took too long',
      message: 'The automatic check stopped after reaching its time limit.',
      nextStep: 'Try again later. If it continues, contact your trainer.',
    };
  }

  if (/public class .* should be declared in a file|class .* is public, should be declared/i.test(diagnostic)) {
    return {
      kind: 'student',
      title: 'Class name and file name do not match',
      message: 'Java requires a public class name to match its .java file name.',
      nextStep: 'Check the required class name in the activity instructions and use it for both the class and file.',
    };
  }

  if (/package\s+org\.mindrot\.jbcrypt\s+does not exist|cannot find symbol[\s\S]{0,240}\bBCrypt\b/i.test(diagnostic)) {
    return {
      kind: 'system',
      title: 'Checker dependency is missing',
      message: 'The Maven build could not find jbcrypt, which the submitted project uses for password hashing.',
      nextStep: 'The checker configuration needs the jbcrypt dependency before this activity can be checked.',
    };
  }

  if (/package .* does not exist|wrong package|package declaration/i.test(diagnostic)) {
    return {
      kind: 'student',
      title: 'Package path may be incorrect',
      message: 'The package declaration or folder path does not match what the test suite expects.',
      nextStep: 'Compare the package at the top of your class with the activity instructions and required test package.',
    };
  }

  if (/cannot find symbol|cannot find class|classnotfoundexception|class .* not found/i.test(diagnostic)) {
    return {
      kind: 'student',
      title: 'A required class or method was not found',
      message: 'The test suite could not find a class, method, or variable it expects.',
      nextStep: 'Check spelling and capitalization, then compare your class and method names with the activity instructions.',
    };
  }

  if (result?.errorType === 'compile') {
    const usefulLine = log.split('\n').find((line) => /\.java:\[\d+,\d+\]|\[ERROR\].*(?:expected|illegal|cannot|does not exist)/i.test(line));
    return {
      kind: 'student',
      title: 'Code could not compile',
      message: usefulLine ? usefulLine.replace(/^\s*\[ERROR\]\s*/, '').trim() : 'Java found a syntax or compilation problem in the submitted code.',
      nextStep: 'Review the indicated line and make sure the required classes, packages, and method names are present.',
    };
  }

  return {
    kind: 'student',
    title: 'Some checks did not pass',
    message: 'Compare the failed check below with the activity instructions and sample output.',
    nextStep: '',
  };
}

function formatDuration(durationMs) {
  const duration = Number(durationMs) || 0;
  return duration >= 1000 ? `${(duration / 1000).toFixed(1)} sec` : `${duration} ms`;
}

export default function TestResultModal({ submissionId, onClose }) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const manualStatus = result?.submission?.gradeSource === 'manual'
    ? result.submission.status
    : null;
  const isPendingManualReview = result?.submission?.status === 'pending_review';
  const isManuallyGraded = manualStatus === 'passed' || manualStatus === 'failed';
  const isPassed = isManuallyGraded
    ? manualStatus === 'passed'
    : result
      && !result.errorType
      && Number(result.testsTotal) > 0
      && (Number(result.testsPassed) / Number(result.testsTotal)) >= 0.8;
  const failureInfo = result && !isPendingManualReview && !isPassed ? getFailureInfo(result) : null;
  const tests = Array.isArray(result?.tests) ? result.tests : [];
  const total = Number(result?.testsTotal) || tests.length;
  const passed = Number(result?.testsPassed) || 0;

  useEffect(() => {
    let active = true;
    const fetchResult = async () => {
      try {
        const res = await api.getCheckResult(submissionId);
        if (!active) return;
        if (res.checkResult) {
          setResult({ ...res.checkResult, submission: res.submission });
        } else if (res.submission) {
          setResult({
            testsTotal: 0,
            testsPassed: 0,
            tests: [],
            errorType: null,
            durationMs: 0,
            checkedAt: res.submission.gradedAt || res.submission.submittedAt,
            submission: res.submission,
          });
        } else if (res._id) {
          setResult(res);
        } else {
          setError('We could not find the result for this submission. Please close this window and try again.');
        }
      } catch (err) {
        console.error('Unable to load activity result:', err);
        if (active) setError('The server could not load this result. Please try again in a moment.');
      } finally {
        if (active) setLoading(false);
      }
    };

    if (submissionId) fetchResult();
    return () => { active = false; };
  }, [submissionId]);

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content kodigo-card border-0 shadow-lg">
          <div className="modal-header bg-kodigo-navy text-white">
            <h5 className="modal-title d-flex align-items-center gap-2">
              <i className="bi bi-clipboard-check text-kodigo-blue"></i> Activity Check Results
            </h5>
            <button type="button" className="btn-close btn-close-white" aria-label="Close" onClick={onClose}></button>
          </div>

          <div className="modal-body p-4">
            {loading ? (
              <div className="text-center py-4">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Loading result...</span>
                </div>
              </div>
            ) : error ? (
              <div className="alert alert-warning mb-0" role="alert">
                <strong>Result unavailable.</strong> {error}
              </div>
            ) : result ? (
              <>
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 p-3 bg-light rounded border">
                  <div>
                    <h4 className="fw-bold mb-1">
                      {isPendingManualReview
                        ? 'Waiting for trainer review'
                        : isManuallyGraded
                        ? `Manually marked ${manualStatus === 'passed' ? 'Passed' : 'Failed'}`
                        : total > 0 ? `${passed} of ${total} checks passed` : 'Automatic check did not run'}
                    </h4>
                    <span className="text-muted small">
                      {isPendingManualReview
                        ? `Submitted ${new Date(result.submission.submittedAt || Date.now()).toLocaleString()}`
                        : isManuallyGraded
                        ? `Graded ${new Date(result.submission.gradedAt || result.checkedAt || Date.now()).toLocaleString()}`
                        : `Checked ${new Date(result.checkedAt || Date.now()).toLocaleString()} · ${formatDuration(result.durationMs)}`}
                    </span>
                  </div>
                  {isPendingManualReview ? (
                    <span className="badge bg-primary fs-6">FOR TRAINER REVIEW</span>
                  ) : isPassed ? (
                    <span className="badge-pass fs-6"><i className="bi bi-check-circle-fill me-1"></i> {isManuallyGraded ? 'MANUALLY PASSED' : 'PASSED'}</span>
                  ) : !isManuallyGraded && failureInfo?.kind === 'system' ? (
                    <span className="badge bg-warning text-dark fs-6"><i className="bi bi-exclamation-circle-fill me-1"></i> CHECKER ISSUE</span>
                  ) : (
                    <span className="badge-fail fs-6"><i className="bi bi-x-circle-fill me-1"></i> {isManuallyGraded ? 'MANUALLY FAILED' : 'FAILED'}</span>
                  )}
                </div>

                {isManuallyGraded && (
                  <div className="alert alert-info mb-4" role="status">
                    Manually graded by {[result.submission.gradedBy?.firstName, result.submission.gradedBy?.lastName].filter(Boolean).join(' ') || result.submission.gradedBy?.email || 'your instructor'}.
                  </div>
                )}

                {isPendingManualReview && (
                  <div className="alert alert-info mb-4" role="status">
                    Your submission has been received. Your trainer will review it and mark it as passed or failed.
                  </div>
                )}

                {!isPendingManualReview && !isManuallyGraded && failureInfo && (
                  <div
                    className={`alert ${failureInfo.kind === 'system' ? 'alert-warning' : 'alert-danger'} mb-4`}
                    role="alert"
                    style={{ maxWidth: '100%', minWidth: 0, overflowWrap: 'anywhere', wordBreak: 'break-word' }}
                  >
                    <div className="fw-bold mb-1">{failureInfo.title}</div>
                    <div style={{ minWidth: 0, overflowWrap: 'anywhere', wordBreak: 'break-word' }}>{failureInfo.message}</div>
                    {failureInfo.nextStep && (
                      <div className="small mt-2" style={{ minWidth: 0, overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                        {failureInfo.nextStep}
                      </div>
                    )}
                  </div>
                )}

                {tests.length > 0 ? (
                  <>
                    <h6 className="fw-bold mb-3 text-kodigo-navy">
                      {isManuallyGraded ? 'Automatic checker details' : 'Check details'}
                    </h6>
                    <div className="list-group">
                      {tests.map((test, index) => (
                        <div key={`${test.name}-${index}`} className={`list-group-item d-flex flex-column gap-1 py-3 ${test.passed ? 'border-success-subtle' : 'border-danger-subtle'}`}>
                          <div className="d-flex justify-content-between align-items-center gap-2">
                            <span className="fw-semibold">{test.name || `Check ${index + 1}`}</span>
                            <span className={`badge ${test.passed ? 'bg-success' : 'bg-danger'}`}>
                              {test.passed ? 'Passed' : 'Needs attention'}
                            </span>
                          </div>
                          {!test.passed && test.details && (
                            <div className="small text-danger-emphasis mt-1">
                              {cleanTestDetails(test.details)}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                ) : !isPendingManualReview && !isManuallyGraded && !isPassed && result.errorType !== 'late' ? (
                  <p className="text-muted small mb-0">No individual test details are available for this check.</p>
                ) : null}

                {!isPendingManualReview && !isManuallyGraded && (
                  <div className="alert alert-info small mt-4 mb-0" role="note">
                    Automated checking can make mistakes. If you think this result is wrong, please contact your instructor.
                  </div>
                )}
              </>
            ) : (
              <p className="text-muted text-center py-3 mb-0">No test results are available.</p>
            )}
          </div>

          <div className="modal-footer bg-light">
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}
