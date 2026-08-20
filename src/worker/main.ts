/**
 * Le worker est volontairement inactif dans le starter.
 * Il sera branché sur ProcessingJob au checkpoint-06-rag-ready-local.
 */
export function startWorker(): void {
  console.info('SourceLab worker scaffold ready; no job source configured.');
}

startWorker();
