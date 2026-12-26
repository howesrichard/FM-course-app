// Runs the typed code in Pyodide (Python compiled to WebAssembly), off the main thread so
// that an endless loop cannot freeze the page: the page simply replaces this worker.
const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
importScripts(PYODIDE_URL + "pyodide.js");

const FILES = ["stage_object.py", "zoo.py", "instrument_classes.py", "checks.py", "harness.py"];

const ready = (async () => {
  const pyodide = await loadPyodide({ indexURL: PYODIDE_URL });
  const read = async (name) => {
    const response = await fetch("../py/" + name);
    if (!response.ok) throw new Error("could not load py/" + name);
    return response.text();
  };
  // instrument_classes.py imports brentq from SciPy, which is a large download in a browser.
  // A small stand-in under the same name keeps the module itself unchanged.
  pyodide.FS.mkdir("scipy");
  pyodide.FS.writeFile("scipy/__init__.py", "");
  pyodide.FS.writeFile("scipy/optimize.py", await read("brentq_stand_in.py"));
  for (const name of FILES) pyodide.FS.writeFile(name, await read(name));
  pyodide.runPython("import harness");
  postMessage({ type: "ready", classes: JSON.parse(pyodide.runPython("harness.classes()")) });
  return pyodide;
})();
ready.catch((err) => postMessage({ type: "fatal", message: String(err) }));

onmessage = async (event) => {
  const request = event.data;
  try {
    const pyodide = await ready;
    postMessage({ type: "started", id: request.id });
    pyodide.globals.set("_request", JSON.stringify(request));
    const result = JSON.parse(pyodide.runPython("harness.run(_request)"));
    postMessage({ type: "result", id: request.id, result });
  } catch (err) {
    postMessage({ type: "result", id: request.id, result: {
      stdout: "", value: null, events: [], snapshot: null, check: null,
      error: { type: "InternalError", text: String(err), line: null, hint: "Something went wrong inside the app. Try again." },
    } });
  }
};
