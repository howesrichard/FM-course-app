// Draws the bond desk: one row for each instrument, with its cash flows on a shared time line.
// Money received is drawn above the line and money paid below it.
const DeskStage = (() => {
  const LEFT = 215, RIGHT = 965, TOP = 34, BOTTOM = 402, MAX_ROWS = 5;
  const before = new Map();   // "key:index" -> the amount drawn last time, so a change can be animated
  const known = new Set();    // the instruments drawn last time
  let svg;

  const money = (value) => value.toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function init(element) {
    svg = element;
    sync({ instruments: [] });
  }

  function niceEnd(longest) {
    for (const end of [0.5, 1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30]) if (longest <= end + 1e-9) return end;
    return Math.ceil(longest / 10) * 10;
  }

  // Group cash flows on the same date into one stack: [{ time, parts: [amount, ...] }]
  function stacks(flows) {
    const byTime = new Map();
    for (const [time, amount] of flows) {
      if (Math.abs(amount) < 1e-9) continue;      // a coupon of zero is nothing to draw
      const key = time.toFixed(6);
      if (!byTime.has(key)) byTime.set(key, { time, up: [], down: [] });
      (amount >= 0 ? byTime.get(key).up : byTime.get(key).down).push(amount);
    }
    return [...byTime.values()].sort((a, b) => a.time - b.time);
  }

  function sync(snapshot) {
    // A row for each instrument that has a name. One that is only inside a portfolio is drawn there.
    const all = snapshot.instruments.filter((row) => row.names.length);
    const rows = all.slice(-MAX_ROWS);
    if (!rows.length) {
      svg.innerHTML = `<rect width="1000" height="440" fill="#fff"/>
        <text x="500" y="200" text-anchor="middle" class="empty">No instruments yet. Make one and its cash flows will appear here.</text>
        <text x="500" y="230" text-anchor="middle" class="empty code">bill = BankBill(face_value=100, days=90, ytm=0.045)</text>`;
      before.clear(); known.clear();
      return;
    }
    const longest = Math.max(...rows.flatMap((row) => row.flows.map((flow) => flow[0])), 0.25);
    const end = niceEnd(longest);
    const xOf = (time) => LEFT + 20 + (time / end) * (RIGHT - LEFT - 40);
    const rowHeight = Math.min(150, (BOTTOM - TOP) / rows.length);
    const half = rowHeight / 2 - 13;
    const biggest = Math.max(1e-9, ...rows.flatMap((row) => stacks(row.flows).map((stack) =>
      Math.max(stack.up.reduce((a, b) => a + b, 0), -stack.down.reduce((a, b) => a + b, 0)))));
    const tickStep = end <= 1 ? 0.25 : end <= 3 ? 0.5 : end <= 10 ? 1 : 5;

    let out = `<rect width="1000" height="440" fill="#fff"/>
      <g class="legend"><rect x="${RIGHT - 190}" y="10" width="11" height="11" class="up"/><text x="${RIGHT - 174}" y="20">received</text>
      <rect x="${RIGHT - 96}" y="10" width="11" height="11" class="down"/><text x="${RIGHT - 80}" y="20">paid</text></g>`;
    for (let tick = 0; tick <= end + 1e-9; tick += tickStep) {
      out += `<line x1="${xOf(tick)}" y1="${TOP}" x2="${xOf(tick)}" y2="${BOTTOM}" class="grid"/>
        <text x="${xOf(tick)}" y="${BOTTOM + 17}" text-anchor="middle" class="tick">${+tick.toFixed(2)}</text>`;
    }
    out += `<text x="${RIGHT}" y="${BOTTOM + 33}" text-anchor="end" class="tick">years from today</text>`;
    if (all.length > rows.length) {
      out += `<text x="${LEFT}" y="20" class="tick">Showing the last ${rows.length} of ${all.length} instruments</text>`;
    }

    rows.forEach((row, index) => {
      const middle = TOP + rowHeight * index + rowHeight / 2;
      const name = row.names.length ? row.names.join(", ") : "(no name)";
      const fresh = !known.has(row.key);
      const lines = row.cls === "Portfolio"
        ? [`total value ${money(row.price)}`, `${row.members.length} instrument${row.members.length === 1 ? "" : "s"}`]
        : row.price == null ? [`${row.flows.length} cash flows`]
        : [`price ${row.price.toFixed(4)}`, row.ytm == null ? "ytm None" : `ytm ${(row.ytm * 100).toFixed(4)}%`];
      out += `<g class="row${fresh ? " fresh" : ""}">
        ${index ? `<line x1="12" y1="${middle - rowHeight / 2}" x2="988" y2="${middle - rowHeight / 2}" class="divider"/>` : ""}
        <text x="16" y="${middle - 14}" class="var">${esc(name.length > 20 ? name.slice(0, 19) + "…" : name)}</text>
        <text x="16" y="${middle + 4}" class="cls">${esc(row.cls)}</text>
        ${lines.map((line, i) => `<text x="16" y="${middle + 21 + i * 15}" class="fact">${esc(line)}</text>`).join("")}
        <line x1="${LEFT}" y1="${middle}" x2="${RIGHT}" y2="${middle}" class="axis"/>`;
      const groups = stacks(row.flows);
      const gap = groups.length > 1 ? (xOf(groups[1].time) - xOf(groups[0].time)) : 200;
      const spacing = Math.min(...groups.slice(1).map((g, i) => xOf(g.time) - xOf(groups[i].time)), 200);
      const width = Math.max(4, Math.min(18, spacing * 0.55, gap * 0.55));
      const labelled = spacing >= 46 && rowHeight >= 62;
      groups.forEach((stack, g) => {
        const x = xOf(stack.time);
        for (const [parts, sign, cls] of [[stack.up, 1, "up"], [stack.down, -1, "down"]]) {
          let offset = 0;
          const total = parts.reduce((a, b) => a + b, 0);
          parts.forEach((amount, p) => {
            const height = Math.max(3, (Math.abs(amount) / biggest) * half);
            const y = sign > 0 ? middle - offset - height : middle + offset;
            const id = `${row.key}:${g}:${cls}:${p}`;
            const old = before.get(id);
            const from = old === undefined ? 0 : Math.max(0.02, Math.abs(old) / Math.abs(amount || 1e-9));
            before.set(id, amount);
            out += `<rect class="bar ${cls}" x="${x - width / 2}" y="${y}" width="${width}" height="${height}"
              data-from="${from}" data-origin="${sign > 0 ? "bottom" : "top"}">
              <title>${money(amount)} at ${+stack.time.toFixed(4)} years</title></rect>`;
            offset += height + (parts.length > 1 ? 1.5 : 0);
          });
          if (parts.length && labelled) {
            const y = sign > 0 ? middle - offset - 4 : middle + offset + 12;
            out += `<text x="${x}" y="${y}" text-anchor="middle" class="amount ${cls}">${money(total)}</text>`;
          }
        }
      });
      out += `</g>`;
    });
    svg.innerHTML = out;
    known.clear();
    rows.forEach((row) => known.add(row.key));

    // Start each bar at the height it had before, then let the CSS transition bring it to the new one.
    const bars = [...svg.querySelectorAll(".bar")];
    for (const bar of bars) {
      bar.style.transformOrigin = `center ${bar.dataset.origin}`;
      if (Math.abs(+bar.dataset.from - 1) > 1e-6) {
        bar.style.transition = "none";
        bar.style.transform = `scaleY(${bar.dataset.from})`;
        bar.classList.add("changed");
      }
    }
    svg.getBoundingClientRect();
    requestAnimationFrame(() => {
      for (const bar of bars) { bar.style.transition = ""; bar.style.transform = "scaleY(1)"; }
    });
  }

  return { init, sync };
})();
