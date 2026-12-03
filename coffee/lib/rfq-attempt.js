// Keep an uncertain send on the same immutable request; only a confirmed
// application-level 400 rejection is safe to correct as a fresh submission.
export function rfqAttemptForSubmission(pending, submission, createId) {
  return pending || { ...submission, submissionId: createId() };
}

export function rfqAttemptAfterResponse(pending, status, body) {
  return status === 400 && body?.ok === false ? null : pending;
}
