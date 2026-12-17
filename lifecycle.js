export const LIFECYCLE_KEY = 'dshRunningSessionsLifecycle';
export function initialLifecycle(_header, inheritedEventCount = 0) {
  return {status:'none', lastAt:0, startedAt:0, endedAt:null, detail:'', turn:0, ownFrom:inheritedEventCount};
}
export function foldLifecycle(state, event) {
  if (event.seq < state.ownFrom) return state;
  if (event.type === 'turn/start') {
    return {...state, status:'running', lastAt:event.time, startedAt:event.time, endedAt:null, detail:'', turn:event.data.turn};
  }
  if (event.type !== 'turn/end') return state;
  const reason = event.data.reason;
  const known = ['completed','error','aborted','blocked','max-tokens','interrupted','forked'];
  const status = known.includes(reason.kind) ? reason.kind : 'unknown';
  const detail = reason.kind === 'error' ? [reason.error?.code, reason.error?.message].filter(Boolean).join(': ')
    : reason.kind === 'aborted' ? reason.reason?.kind || '' : '';
  return {...state, status, lastAt:event.time, endedAt:event.time, detail:detail.slice(0,500), turn:event.data.turn};
}
