// Draws the zoo: a sky, a strip of grass and a strip of water, with one picture for each animal.
// Python reports what happened as a list of events, and play() acts them out one at a time.
const ZooStage = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const INK = "#1c2530";
  const GROUND_Y = 312, SKY_Y = 140, WATER_Y = 386;
  const HEIGHT = { dog: 92, cat: 96, duck: 78, bird: 78, owl: 80, fish: 44, blob: 64 };
  const nodes = new Map();   // id -> { element, state }
  let svg, layer, speed = 1;

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms * speed));
  const px = (x) => 70 + x * 8.6;
  const py = (state) => (state.kind === "fish" ? WATER_Y : state.flying ? SKY_Y : GROUND_Y);

  const eye = (x, y, r = 4.6) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + 1.2}" cy="${y}" r="${r * 0.55}" fill="${INK}"/>`;

  // Every picture is drawn facing right, with its feet at (0, 0).
  const ART = {
    dog: () => `
      <path class="tail" d="M-40,-46 q-17,-8 -15,-30" stroke="var(--d)" stroke-width="8" fill="none" stroke-linecap="round"/>
      <rect class="leg a" x="-36" y="-28" width="10" height="28" rx="5" fill="var(--d)"/>
      <rect class="leg b" x="14" y="-28" width="10" height="28" rx="5" fill="var(--d)"/>
      <rect x="-44" y="-60" width="80" height="40" rx="19" fill="var(--c)"/>
      <rect class="leg b" x="-26" y="-28" width="10" height="28" rx="5" fill="var(--c)"/>
      <rect class="leg a" x="24" y="-28" width="10" height="28" rx="5" fill="var(--c)"/>
      <g class="head">
        <circle cx="36" cy="-68" r="22" fill="var(--c)"/>
        <ellipse cx="54" cy="-61" rx="14" ry="10.5" fill="var(--l)"/>
        <circle cx="65" cy="-65" r="4.2" fill="${INK}"/>
        <path d="M49,-56 q7,6 14,0" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        ${eye(41, -74)}
        <ellipse cx="21" cy="-70" rx="8.5" ry="17" fill="var(--d)" transform="rotate(16 21 -70)"/>
      </g>`,
    cat: () => `
      <path class="tail" d="M-36,-40 q-24,-6 -17,-46" stroke="var(--d)" stroke-width="7" fill="none" stroke-linecap="round"/>
      <rect class="leg a" x="-32" y="-24" width="9" height="24" rx="4.5" fill="var(--d)"/>
      <rect class="leg b" x="12" y="-24" width="9" height="24" rx="4.5" fill="var(--d)"/>
      <rect x="-40" y="-54" width="72" height="34" rx="17" fill="var(--c)"/>
      <rect class="leg b" x="-23" y="-24" width="9" height="24" rx="4.5" fill="var(--c)"/>
      <rect class="leg a" x="21" y="-24" width="9" height="24" rx="4.5" fill="var(--c)"/>
      <g class="head">
        <polygon points="16,-74 20,-97 33,-82" fill="var(--c)"/>
        <polygon points="35,-82 48,-97 52,-74" fill="var(--c)"/>
        <polygon points="19,-78 21.5,-90 28,-82" fill="var(--l)"/>
        <polygon points="40,-82 46.5,-90 49,-78" fill="var(--l)"/>
        <circle cx="34" cy="-62" r="20" fill="var(--c)"/>
        <circle cx="29" cy="-66" r="4.8" fill="#dfe98a"/><ellipse cx="29.6" cy="-66" rx="1.7" ry="4" fill="${INK}"/>
        <circle cx="44" cy="-66" r="4.8" fill="#dfe98a"/><ellipse cx="44.6" cy="-66" rx="1.7" ry="4" fill="${INK}"/>
        <polygon points="36,-58 42,-58 39,-54" fill="#e79aa3"/>
        <path d="M39,-54 q-3,4 -6,2 M39,-54 q3,4 6,2" stroke="${INK}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
        <path d="M49,-57 h12 M49,-54 l11,3 M24,-57 h-10 M24,-54 l-9,3" stroke="${INK}" stroke-width="1" opacity="0.55"/>
      </g>`,
    duck: (beak = 22) => `
      <path d="M-6,-12 v10 h-7 M9,-12 v10 h-7" stroke="#e8862a" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <polygon points="-26,-40 -47,-54 -30,-24" fill="var(--d)"/>
      <ellipse cx="0" cy="-32" rx="33" ry="23" fill="var(--c)"/>
      <g class="head">
        <rect x="14" y="-58" width="20" height="26" rx="10" fill="var(--c)"/>
        <circle cx="26" cy="-62" r="16" fill="var(--c)"/>
        <polygon points="39,-67 ${39 + beak},-60 39,-54" fill="#e8862a"/>
        ${eye(30, -66, 4.2)}
      </g>
      <ellipse class="wing" cx="-5" cy="-33" rx="18" ry="12.5" fill="var(--d)"/>`,
    bird: () => ART.duck(12),
    owl: () => `
      <path d="M-9,-4 v5 M-14,1 h10 M9,-4 v5 M4,1 h10" stroke="#e8862a" stroke-width="4" fill="none" stroke-linecap="round"/>
      <polygon points="-22,-58 -20,-82 -6,-66" fill="var(--d)"/>
      <polygon points="22,-58 20,-82 6,-66" fill="var(--d)"/>
      <ellipse class="wing left" cx="-25" cy="-34" rx="9" ry="22" fill="var(--d)"/>
      <ellipse class="wing right" cx="25" cy="-34" rx="9" ry="22" fill="var(--d)"/>
      <ellipse cx="0" cy="-38" rx="27" ry="35" fill="var(--c)"/>
      <ellipse cx="0" cy="-27" rx="16" ry="21" fill="var(--l)"/>
      <g class="head">
        <circle cx="-11" cy="-52" r="11" fill="#fff"/><circle cx="-10" cy="-52" r="5" fill="${INK}"/>
        <circle cx="11" cy="-52" r="11" fill="#fff"/><circle cx="12" cy="-52" r="5" fill="${INK}"/>
        <polygon points="-5,-45 5,-45 0,-35" fill="#e8862a"/>
      </g>`,
    fish: () => `
      <polygon class="tail" points="-24,-20 -48,-36 -48,-4" fill="var(--d)"/>
      <polygon points="-8,-33 6,-46 12,-32" fill="var(--d)"/>
      <ellipse cx="2" cy="-20" rx="31" ry="18" fill="var(--c)"/>
      <path d="M8,-32 q-9,12 0,24" stroke="var(--d)" stroke-width="2" fill="none"/>
      <polygon points="-6,-12 4,-12 -4,-3" fill="var(--d)"/>
      <g class="head">${eye(19, -24, 5)}
        <path d="M27,-14 q4,1 5,-2" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      </g>`,
    blob: () => `
      <ellipse cx="-11" cy="-3" rx="9" ry="5" fill="var(--d)"/><ellipse cx="11" cy="-3" rx="9" ry="5" fill="var(--d)"/>
      <path d="M-28,-26 a28,30 0 0 1 56,0 v10 a14,14 0 0 1 -14,14 h-28 a14,14 0 0 1 -14,-14 z" fill="var(--c)"/>
      <g class="head">${eye(-9, -34, 5)}${eye(9, -34, 5)}
        <path d="M-7,-20 q7,6 14,0" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      </g>`,
  };

  const SCENE = `
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#bfe0f5"/><stop offset="1" stop-color="#eaf5fb"/></linearGradient>
      <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#7cc0e0"/><stop offset="1" stop-color="#3d8fbd"/></linearGradient>
    </defs>
    <rect width="1000" height="260" fill="url(#sky)"/>
    <circle cx="905" cy="62" r="34" fill="#ffd866"/>
    <g class="cloud" fill="#fff" opacity="0.9">
      <ellipse cx="170" cy="70" rx="46" ry="17"/><ellipse cx="200" cy="56" rx="30" ry="17"/><ellipse cx="140" cy="60" rx="24" ry="13"/></g>
    <g class="cloud slow" fill="#fff" opacity="0.8">
      <ellipse cx="610" cy="104" rx="40" ry="14"/><ellipse cx="636" cy="93" rx="25" ry="14"/></g>
    <path d="M0,262 Q160,206 330,250 T660,240 T1000,236 V300 H0 Z" fill="#b5d99a"/>
    <rect y="252" width="1000" height="100" fill="#8cc472"/>
    <path d="M0,270 H1000" stroke="#7db763" stroke-width="2"/>
    <rect y="336" width="1000" height="104" fill="url(#water)"/>
    <path class="waves" d="M-40,338 q20,-9 40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 V330 H-40 Z" fill="#8cc472"/>
    <text id="zoo-empty" x="500" y="200" text-anchor="middle" class="empty">The stage is empty. Make an object and it will appear here.</text>
    <g id="zoo-animals"></g>`;

  function init(element) {
    svg = element;
    svg.innerHTML = SCENE;
    layer = svg.querySelector("#zoo-animals");
  }

  function place(node) {
    const s = node.state;
    node.element.style.transform = `translate(${px(s.x)}px, ${py(s)}px)`;
    node.element.querySelector(".scale").style.transform = `scale(${s.size})`;
    node.element.style.setProperty("--c", s.colour);
    node.element.classList.toggle("flying", !!s.flying);
    node.element.querySelector(".name").textContent = s.name;
    node.element.querySelectorAll(".pip").forEach((pip, i) => pip.classList.toggle("on", i < s.energy));
    const flag = node.element.querySelector(".flag");
    flag.style.display = s.zoo ? "" : "none";
    flag.querySelector("text").textContent = s.zoo || "";
    const width = Math.max(40, (s.zoo || "").length * 6.4 + 14);
    flag.querySelector("rect").setAttribute("width", width);
    flag.querySelector("rect").setAttribute("x", -width / 2);
    node.element.querySelector(".bubble").style.transform =
      `translate(0px, ${-(HEIGHT[s.kind] || 70) * s.size - 14}px)`;
  }

  function create(state) {
    const element = document.createElementNS(NS, "g");
    element.setAttribute("class", `animal kind-${state.kind}`);
    element.dataset.id = state.id;
    element.style.setProperty("--delay", `${-(state.id * 0.37) % 2.4}s`);
    const pips = [0, 1, 2, 3, 4].map((i) => `<circle class="pip" cx="${(i - 2) * 9}" cy="31" r="3.2"/>`).join("");
    element.innerHTML = `
      <ellipse class="shadow" cx="0" cy="2" rx="38" ry="6"/>
      <g class="flip"><g class="scale"><g class="act"><g class="art">${(ART[state.kind] || ART.blob)()}</g></g></g></g>
      <g class="tag"><text class="name" y="20" text-anchor="middle"></text>${pips}
        <g class="flag"><rect y="38" height="15" rx="7.5"/><text y="49" text-anchor="middle"></text></g></g>
      <g class="bubble"><rect x="-10" y="-30" width="20" height="28" rx="12"/><path d="M-6,-3 l6,9 l6,-9 z"/><text y="-11" text-anchor="middle"></text></g>`;
    layer.appendChild(element);
    const node = { element, state: { ...state } };
    nodes.set(state.id, node);
    place(node);
    svg.querySelector("#zoo-empty").style.display = "none";
    return node;
  }

  async function bubble(node, words, ms = 950) {
    const group = node.element.querySelector(".bubble");
    const width = Math.max(44, words.length * 8.2 + 22);
    group.querySelector("text").textContent = words;
    group.querySelector("rect").setAttribute("x", -width / 2);
    group.querySelector("rect").setAttribute("width", width);
    layer.appendChild(node.element);          // bring the speaker to the front
    group.classList.add("show");
    node.element.classList.add("talking");
    await wait(ms);
    group.classList.remove("show");
    node.element.classList.remove("talking");
    await wait(120);
  }

  async function animate(node, name, ms) {
    node.element.classList.add(name);
    await wait(ms);
    node.element.classList.remove(name);
  }

  // Slide an animal to a horizontal position in pixels, facing the way it is going.
  async function slide(node, toPx, fromPx) {
    const ms = Math.min(1500, Math.max(350, Math.abs(toPx - fromPx) * 2.6)) * speed;
    if (toPx !== fromPx) node.element.querySelector(".flip").style.transform = `scaleX(${toPx < fromPx ? -1 : 1})`;
    node.element.style.transitionDuration = `${ms}ms`;
    node.element.classList.add("moving");
    node.element.style.transform = `translate(${toPx}px, ${py(node.state)}px)`;
    await new Promise((resolve) => setTimeout(resolve, ms));
    node.element.classList.remove("moving");
    node.element.style.transitionDuration = "";
  }

  function prop(tag, attributes) {
    const element = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    svg.appendChild(element);
    return element;
  }

  async function act(node, event) {
    const s = node.state;
    if (event.action === "jump") {
      await animate(node, "jump", 650);
    } else if (event.action === "eat") {
      const side = node.element.querySelector(".flip").style.transform.includes("-1") ? -1 : 1;
      const apple = prop("g", { class: "apple", transform: `translate(${px(s.x) + side * 58 * s.size}, ${py(s) - 34 * s.size})` });
      apple.innerHTML = `<circle r="9" fill="#d8433b"/><path d="M0,-8 q2,-7 8,-8" stroke="#3f7d3a" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
      await animate(node, "munch", 800);
      apple.remove();
    } else if (event.action === "purr") {
      await Promise.all([animate(node, "wiggle", 1000), bubble(node, "Purrrr", 880)]);
    } else if (event.action === "fetch") {
      const from = px(s.x);
      const to = from + (s.x > 62 ? -230 : 230);
      const ball = prop("circle", { class: "ball", r: 8, cx: from, cy: py(s) - 40 });
      await wait(30);
      ball.style.transform = `translate(${to - from}px, 32px)`;
      await wait(450);
      await slide(node, to - Math.sign(to - from) * 50, from);
      ball.remove();
      await slide(node, from, to);
      node.element.querySelector(".flip").style.transform = "scaleX(1)";
      await animate(node, "jump", 500);
    } else if (event.action === "join") {
      s.zoo = event.zoo;
      place(node);
      await animate(node, "joined", 450);
    }
  }

  async function playOne(event) {
    if (event.kind === "appear") {
      const node = nodes.get(event.id) || create(event.state);
      await animate(node, "pop", 520);
      return;
    }
    const node = nodes.get(event.id);
    if (!node) return;
    const s = node.state;
    if (event.kind === "say") return bubble(node, event.words);
    if (event.kind === "act") return act(node, event);
    if (event.kind !== "set" || s[event.name] === event.value) return;
    const before = s[event.name];
    s[event.name] = event.value;
    if (event.name === "x") {
      await slide(node, px(event.value), px(before));
    } else if (event.name === "flying") {
      place(node);
      await wait(750);
    } else {
      place(node);
      await wait(event.name === "energy" ? 220 : 420);
    }
  }

  // Act out the events of one run, then make sure the picture matches Python exactly.
  async function play(events, snapshot) {
    speed = events.length > 30 ? 0.3 : events.length > 12 ? 0.55 : 1;
    for (const event of events) await playOne(event);
    speed = 1;
    sync(snapshot);
  }

  function sync(snapshot) {
    const live = new Set(snapshot.animals.map((animal) => animal.id));
    for (const [id, node] of nodes) if (!live.has(id)) { node.element.remove(); nodes.delete(id); }
    for (const animal of snapshot.animals) {
      const node = nodes.get(animal.id) || create(animal);
      Object.assign(node.state, animal);
      place(node);
    }
    svg.querySelector("#zoo-empty").style.display = nodes.size ? "none" : "";
  }

  function spotlight(id, on) {
    const node = nodes.get(id);
    if (node) node.element.classList.toggle("spot", on);
  }

  return { init, play, sync, spotlight };
})();
