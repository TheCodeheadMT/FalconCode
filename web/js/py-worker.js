import { loadPyodide } from '/vendor/pyodide/pyodide.mjs';
const ready = (async () => {
  const py = await loadPyodide({ indexURL: '/vendor/pyodide/' });
  const source = await (await fetch('/js/harness.py')).text();
  py.FS.writeFile('harness.py', source);
  py.runPython('import sys; sys.path.insert(0, "."); import harness');
  const mod = py.pyimport('harness');
  postMessage({ ready: true });
  return mod;
})();
ready.catch((e) => postMessage({ failed: String(e) }));
onmessage = async ({ data: { id, op, code, arg } }) => {
  try {
    const mod = await ready;
    postMessage({ id, started: true });
    postMessage({ id, result: JSON.parse(op === 'grade' ? mod.grade_json(code, arg) : mod.run_json(code, arg)) });
  } catch (e) { postMessage({ id, crash: String(e) }); }
};
