// Runs Python in a background worker, so an endless loop can be stopped by replacing the worker.
const LIMIT = 4000;
let worker, seq = 0, status = 'loading';
const jobs = new Map(), watchers = new Set();
const setStatus = (s) => { status = s; watchers.forEach((f) => f(s)); };

function boot() {
  setStatus('loading');
  const mine = (worker = new Worker(new URL('./py-worker.js', import.meta.url), { type: 'module' }));
  const fail = () => { if (mine !== worker) return; setStatus('failed'); for (const j of jobs.values()) j.reject(new Error("Python couldn't start. Reload the page to try again.")); jobs.clear(); };
  mine.onerror = fail;
  mine.onmessage = ({ data }) => {
    if (data.ready) return setStatus('ready');
    if (data.failed) return fail();
    const job = jobs.get(data.id);
    if (!job) return;
    if (data.started) {
      job.timer = setTimeout(() => { jobs.delete(data.id); mine.terminate(); boot(); job.resolve(stopped()); }, LIMIT);
      return;
    }
    clearTimeout(job.timer); jobs.delete(data.id);
    data.crash ? job.reject(new Error('Python stopped unexpectedly. Try again.')) : job.resolve(data.result);
  };
}

function stopped() {
  const error = { type: 'Stopped', msg: 'Your program ran for 4 seconds without finishing.', line: null };
  return { passed: false, tag: 'infinite_loop', error, screen: '', memory: [], checks: [{ ok: false, label: 'Finishes in time', why: error.msg }] };
}

function call(op, code, arg) {
  if (!worker || status === 'failed') boot();
  return new Promise((resolve, reject) => { const id = ++seq; jobs.set(id, { resolve, reject }); worker.postMessage({ id, op, code, arg: JSON.stringify(arg) }); });
}
export const python = {
  start: () => worker || boot(),
  run: (code, inputs = [], preset = {}, files = {}) => call('run', code, { inputs, preset, files }),
  grade: (code, challenge) => call('grade', code, challenge),
  play: (code, args) => call('play', code, args),
  watch(f) { watchers.add(f); f(status); return () => watchers.delete(f); },
};
