// The page: the steps, the editor, the two panels, and the conversation with Python.
const STORE_KEY = "fm-objects-app-v1";
const RUN_TIMEOUT_MS = 8000;      // how long code may run before it is stopped
const $ = (selector) => document.querySelector(selector);
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

let state = { step: 0, passed: {}, history: [] };
try { state = { ...state, ...JSON.parse(localStorage.getItem(STORE_KEY) || "{}") }; } catch (e) { /* storage unavailable */ }
state.step = Math.min(Math.max(0, state.step | 0), LESSONS.length - 1);
const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable */ } };

let classes = null;               // what Python says about the classes, once it has loaded
let snapshot = { animals: [], zoos: [], instruments: [] };
let shown = {};                   // the attribute values drawn last time, to flash the ones that change
let stage = "zoo";
let busy = true;
let animation = Promise.resolve();
let feedback = null;              // { kind: "hint" or "error", text } for the current step

// ---------------------------------------------------------------- running Python

const runner = {
  worker: null, ready: false, job: null, nextId: 1,

  start() {
    this.ready = false;
    setStatus("wait", "Loading Python…");
    this.worker = new Worker("js/worker.js");
    this.worker.onmessage = (event) => this.receive(event.data);
    this.worker.onerror = () => setStatus("bad", "Python failed to load. Reload the page.");
  },

  receive(message) {
    if (message.type === "ready") {
      this.ready = true;
      classes = message.classes;
      setStatus("ok", "Python ready");
      restore();
    } else if (message.type === "fatal") {
      setStatus("bad", "Python failed to load. Check your connection and reload.");
    } else if (this.job && message.id === this.job.id) {
      if (message.type === "started") this.job.timer = setTimeout(() => this.timeout(), RUN_TIMEOUT_MS);
      if (message.type === "result") {
        clearTimeout(this.job.timer);
        const { resolve } = this.job;
        this.job = null;
        resolve(message.result);
      }
    }
  },

  // Sends code to Python. Resolves with {stdout, value, error, events, snapshot, check}.
  submit(code, check) {
    return new Promise((resolve) => {
      this.job = { id: this.nextId++, resolve, timer: null };
      this.worker.postMessage({ id: this.job.id, code, check: check || null });
    });
  },

  timeout() {
    // Still running: most likely a loop that never ends. Replace the worker and rebuild the objects.
    const { resolve } = this.job;
    this.job = null;
    this.worker.terminate();
    this.start();
    resolve({
      stdout: "", value: null, events: [], snapshot: null, check: null, stopped: true,
      error: {
        type: "Timeout", line: null,
        text: `Stopped after ${RUN_TIMEOUT_MS / 1000} seconds: your code was still running.`,
        hint: "This usually means a loop that never ends. Python was restarted and your earlier objects were made again.",
      },
    });
  },
};

function setStatus(kind, text) {
  const pill = $("#py-status");
  pill.className = `pill pill-${kind}`;
  pill.textContent = text;
}

function setBusy(value, note) {
  busy = value;
  $("#run").disabled = value;
  $("#busy").textContent = value ? (note || "") : "";
}

// After a reload or a restart, run again everything that was run before, without the animation,
// so the objects are back. This is what "run all the cells above" does in a notebook.
async function restore() {
  setBusy(true, state.history.length ? "Making your objects again…" : "");
  let last = null;
  for (const code of state.history) last = await runner.submit(code, null);
  if (last && last.snapshot) snapshot = last.snapshot;
  else snapshot = (await runner.submit("", null)).snapshot;
  ZooStage.sync(snapshot);
  DeskStage.sync(snapshot);
  renderAll();
  setBusy(false);
}

async function run() {
  if (busy) return;
  const code = editor.getValue();
  if (!code.trim()) return;
  const lesson = LESSONS[state.step];
  const checkName = ["peek", "end"].includes(lesson.id) ? null : lesson.id;
  setBusy(true, "Running…");
  const result = await runner.submit(code, checkName);
  showOutput(result);
  if (result.stopped) { feedback = null; renderLesson(); return; }   // restore() runs when Python is back

  state.history.push(code);
  if (state.history.length > 400) state.history.shift();
  snapshot = result.snapshot;
  feedback = null;
  if (result.check && result.check.passed) state.passed[lesson.id] = true;
  else if (result.error && !lesson.expectError) feedback = { kind: "error", text: result.error.hint };
  else if (result.check && !state.passed[lesson.id]) feedback = { kind: "hint", text: result.check.message };
  save();

  // Show the stage that the code touched
  if (result.events.some((event) => event.kind === "appear")) setStage("zoo");
  else if (!result.events.length && snapshot.instruments.length && lesson.part === "desk") setStage("desk");

  renderLesson();
  renderDots();
  if (stage === "zoo") {
    animation = animation.then(() => ZooStage.play(result.events, snapshot));
    await animation;
  } else {
    ZooStage.sync(snapshot);
  }
  DeskStage.sync(snapshot);
  renderObjects();
  setBusy(false);
}

function showOutput(result) {
  let html = "";
  if (result.stdout) html += esc(result.stdout);
  if (result.value !== null && result.value !== undefined) html += esc(result.value) + "\n";
  if (result.error) {
    const where = result.error.line ? ` (line ${result.error.line} of your code)` : "";
    html += `<span class="err">${esc(result.error.text)}${where}</span>\n`;
    if (result.stopped) html += esc(result.error.hint) + "\n";
  }
  $("#output").innerHTML = html || `<span class="placeholder">The code ran and printed nothing.</span>`;
}

// ---------------------------------------------------------------- the steps

function fill(text) {
  const lines = (name, group) => (classes ? classes[group].find((c) => c.name === name).lines : "a few");
  return text
    .replace("{dog_lines}", lines("Dog", "zoo"))
    .replace("{bond_lines}", lines("Bond", "desk"))
    .replace("{hidden_lines}", classes ? classes.hidden_lines : "about 130");
}

function renderLesson() {
  const lesson = LESSONS[state.step];
  const done = !!state.passed[lesson.id] || lesson.id === "end";
  const part = lesson.part === "zoo" ? "Part 1: the zoo" : "Part 2: the bond desk";
  let html = `<div class="lesson-body"><div class="crumb">${part} · step ${state.step + 1} of ${LESSONS.length}</div>
    <h1>${esc(lesson.title)}</h1><div class="prose">${fill(lesson.html)}</div>`;
  if (lesson.task) {
    html += `<div class="task${done ? " done" : ""}"><div class="label">${done ? "Done" : "Your turn"}</div>
      <p>${esc(lesson.task)}</p>${lesson.code ? `<pre><code>${esc(lesson.code)}</code></pre>` : ""}</div>`;
  }
  if (done && lesson.after) html += `<div class="after"><div class="label">What happened</div>${fill(lesson.after)}</div>`;
  if (!done && feedback && feedback.text) html += `<div class="feedback ${feedback.kind}">${esc(feedback.text)}</div>`;
  const last = state.step === LESSONS.length - 1;
  html += `</div><div class="actions lesson-nav">
    <button id="back" class="btn" ${state.step === 0 ? "disabled" : ""}>Back</button>
    <span class="spacer"></span>
    ${last ? "" : `<button id="next" class="btn ${done ? "primary" : "quiet"}">${done ? "Next" : "Skip this step"}</button>`}
  </div>`;
  $("#lesson").innerHTML = html;
  $("#back").onclick = () => goTo(state.step - 1);
  if (!last) $("#next").onclick = () => goTo(state.step + 1);
  $("#show-me").style.display = lesson.code ? "" : "none";
}

function goTo(step) {
  state.step = Math.min(Math.max(0, step), LESSONS.length - 1);
  feedback = null;
  save();
  editor.setValue("");
  $("#output").innerHTML = `<span class="placeholder">What your code prints appears here.</span>`;
  setStage(LESSONS[state.step].part);
  renderLesson();
  renderDots();
  editor.focus();
}

function renderDots() {
  $("#dots").innerHTML = LESSONS.map((lesson, i) => {
    const cls = [i === state.step ? "current" : "", state.passed[lesson.id] ? "done" : "",
      i > 0 && LESSONS[i - 1].part !== lesson.part ? "gap" : ""].join(" ");
    return `<button class="dot ${cls}" data-step="${i}" title="${i + 1}. ${esc(lesson.title)}" aria-label="Step ${i + 1}: ${esc(lesson.title)}"></button>`;
  }).join("");
}
$("#dots").onclick = (event) => { if (event.target.dataset.step) goTo(+event.target.dataset.step); };

// ---------------------------------------------------------------- the stage and the two panels

function setStage(name) {
  stage = name;
  $("#zoo").toggleAttribute("hidden", name !== "zoo");     // an SVG element has no .hidden property
  $("#desk").toggleAttribute("hidden", name !== "desk");
  $("#tab-zoo").classList.toggle("current", name === "zoo");
  $("#tab-desk").classList.toggle("current", name === "desk");
  $("#stage-note").textContent = name === "zoo"
    ? "Each animal is one object" : "Each row is one object, drawn as its cash flows";
  renderObjects();
  renderClasses();
}
$("#tab-zoo").onclick = () => setStage("zoo");
$("#tab-desk").onclick = () => setStage("desk");

function renderObjects() {
  const things = stage === "zoo"
    ? [...snapshot.animals.map((a) => ({ ...a, key: "a" + a.id })), ...snapshot.zoos]
    : snapshot.instruments;
  if (!things.length) {
    $("#objects").innerHTML = `<p class="none">No objects yet. Each one you make gets a card here, with its attributes.</p>`;
    return;
  }
  const next = {};
  $("#objects").innerHTML = things.map((thing) => {
    const names = thing.names.length ? thing.names.map(esc).join(", ") : "";
    const rows = thing.attributes.map(([name, value]) => {
      const id = `${thing.key}.${name}`;
      next[id] = value;
      const changed = id in shown && shown[id] !== value;
      return `<tr class="${changed ? "changed" : ""}"><td>${esc(name)}</td><td>${esc(value)}</td></tr>`;
    }).join("");
    return `<div class="card${thing.key in shownCards ? "" : " fresh"}" data-animal="${thing.id || ""}">
      <div class="card-head">${names ? `<span class="var">${names}</span>`
        : `<span class="var none" title="No name in your code refers to this object">(no name)</span>`}
        <span class="chain">${thing.chain.map((c, i) => `<span class="cls${i ? " parent" : ""}">${esc(c)}</span>`).join("<i>is a</i>")}</span></div>
      <table>${rows}</table></div>`;
  }).join("");
  shown = next;
  shownCards = Object.fromEntries(things.map((thing) => [thing.key, true]));
}
let shownCards = {};

$("#objects").addEventListener("mouseover", (event) => {
  const card = event.target.closest(".card");
  if (card && card.dataset.animal) ZooStage.spotlight(+card.dataset.animal, true);
});
$("#objects").addEventListener("mouseout", (event) => {
  const card = event.target.closest(".card");
  if (card && card.dataset.animal) ZooStage.spotlight(+card.dataset.animal, false);
});

function renderClasses() {
  if (!classes) { $("#classes").innerHTML = `<p class="none">Loading…</p>`; return; }
  const list = classes[stage];
  const depth = (cls) => (cls.parent ? 1 + depth(list.find((c) => c.name === cls.parent)) : 0);
  $("#classes").innerHTML = list.map((cls) => `
    <div class="class" style="margin-left:${depth(cls) * 18}px">
      <div class="class-head">${cls.parent ? `<span class="elbow"></span>` : ""}
        <button class="class-name" data-class="${esc(cls.name)}">${esc(cls.name)}</button>
        <span class="make">${esc(cls.make)}</span></div>
      <div class="methods">${cls.methods.map((m) =>
        `<span class="method${m.overrides ? " own" : ""}" title="${esc(m.doc || (m.overrides ? `${cls.name}'s own version of ${m.name}` : ""))}">${esc(m.name)}(${esc(m.arguments)})</span>`).join("")}
        ${cls.inherited.length ? `<span class="inherited">from ${esc(cls.parent)}: ${cls.inherited.map(esc).join(", ")}</span>` : ""}</div>
    </div>`).join("");
}

let viewer = null;
$("#classes").onclick = (event) => {
  const name = event.target.dataset.class;
  if (!name) return;
  const cls = classes[stage].find((c) => c.name === name);
  $("#source-title").textContent = `class ${cls.name}: ${cls.lines} lines`;
  $("#source-note").textContent = stage === "zoo"
    ? "From zoo.py. You used this class without reading it."
    : "From instrument_classes.py, the module in today's folder. In the file this class is "
      + (cls.name === "BankBill" ? "written as Bank_bill, and BankBill is its second name." : `written exactly as below.`);
  $("#source").showModal();
  $("#source-code").innerHTML = "";
  viewer = CodeMirror($("#source-code"), { value: cls.source, mode: "python", readOnly: true, lineNumbers: true });
  if (LESSONS[state.step].id === "peek") {
    state.passed.peek = true;
    save();
    renderLesson();
    renderDots();
  }
};
$("#source-close").onclick = () => $("#source").close();
$("#source").addEventListener("click", (event) => { if (event.target === $("#source")) $("#source").close(); });

function renderAll() {
  setStage(LESSONS[state.step].part);
  renderLesson();
  renderDots();
}

// ---------------------------------------------------------------- start

const editor = CodeMirror($("#editor"), {
  mode: "python", indentUnit: 4, lineNumbers: false, viewportMargin: Infinity,
  extraKeys: {
    "Shift-Enter": run, "Ctrl-Enter": run, "Cmd-Enter": run,
    Tab: (cm) => cm.replaceSelection("    "),
  },
});

$("#run").onclick = run;
$("#show-me").onclick = () => { editor.setValue(LESSONS[state.step].code); editor.focus(); };
$("#restart").onclick = () => {
  if (!confirm("Clear every object and go back to step 1?")) return;
  state = { step: 0, passed: {}, history: [] };
  save();
  location.reload();
};

ZooStage.init($("#zoo"));
DeskStage.init($("#desk"));
renderAll();
if (location.protocol === "file:") {
  setStatus("bad", "Serve this folder over http: see the README");
} else {
  runner.start();
}
