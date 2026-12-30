(()=>{
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const WHEEL = { radius: 520, step: 0.155, reach: 0.82, box: [150, 94], small: 0.64, tilt: 0.55, rim: 96, pad: 150, drag: 64, response: 0.34 };

const MARK = ["M8 16L36 40L8 64L18 74L54 40L18 6Z", "M52 62H84V74H52Z"];
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function rgbOf(value, fallback) {
  const probe = document.createElement("canvas").getContext("2d");
  probe.fillStyle = value || fallback;
  const color = probe.fillStyle;
  if (color.startsWith("#")) return [1, 3, 5].map((k) => parseInt(color.slice(k, k + 2), 16)).join(",");
  return (color.match(/\d+/g) || [216, 209, 204]).slice(0, 3).join(",");
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function paintTile(kind, { colors, palettes }) {
  const [w, h] = WHEEL.box;
  const canvas = document.createElement("canvas");
  canvas.width = w * 2;
  canvas.height = h * 2;
  const g = canvas.getContext("2d");
  g.scale(2, 2);
  g.fillStyle = colors.paper;
  g.fillRect(0, 0, w, h);
  if (kind === "about") {
    g.strokeStyle = `rgba(${colors.ink},0.14)`;
    g.lineWidth = 0.6;
    for (let y = 8; y < h - 6; y += 4) {
      g.beginPath();
      g.moveTo(8, y);
      g.lineTo(w - 8, y);
      g.stroke();
    }
    const s = 0.62;
    g.save();
    g.translate((w - 88 * s) / 2, 12);
    g.scale(s, s);
    g.fillStyle = `rgba(${colors.ink},0.92)`;
    for (const d of MARK) g.fill(new Path2D(d));
    g.restore();
  } else if (kind === "work") {
    g.fillStyle = `rgba(${colors.ink},0.85)`;
    [[0.1, 0.86], [0.22, 0.6], [0.34, 0.78], [0.46, 0.42], [0.58, 0.7], [0.7, 0.5], [0.82, 0.3]].forEach(([y, len], k) => {
      g.globalAlpha = 0.45 + 0.08 * k;
      g.fillRect(8, 8 + y * (h - 24), (w - 16) * len, 2.4);
    });
    g.globalAlpha = 1;
  } else if (kind === "themes") {
    const list = palettes.length ? palettes : [{ bg: colors.paper, accent: colors.paper, fg: colors.paper }];
    const sw = w / list.length;
    list.forEach((theme, k) => {
      g.fillStyle = theme.bg;
      g.fillRect(k * sw, 0, Math.ceil(sw), h);
      g.fillStyle = theme.accent;
      g.fillRect(k * sw, h * 0.62, Math.ceil(sw), h * 0.16);
      g.fillStyle = theme.fg;
      g.fillRect(k * sw + sw * 0.3, h * 0.3, Math.max(1, sw * 0.4), 2);
    });
  }
  return canvas.toDataURL("image/png");
}

function createWheel(host, { items, palettes = [], initial = 0, onChange, onCommit, onPick }) {
  const n = items.length;
  const layer = make("canvas", "wheel-ink");
  layer.setAttribute("aria-hidden", "true");

  const list = make("ul", "wheel-list");
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", host.getAttribute("aria-label") || "Projects");
  const mark = make("span", "wheel-mark");
  mark.setAttribute("aria-hidden", "true");
  const hint = make("p", "wheel-hint", "Scroll or drag");
  hint.setAttribute("aria-hidden", "true");
  const nodes = items.map((item, k) => {
    const li = make("li");
    li.setAttribute("role", "none");
    const button = make("button", "wheel-item");
    button.type = "button";
    button.dataset.index = String(k);
    button.setAttribute("role", "option");
    button.setAttribute("aria-label", item.label);
    button.tabIndex = -1;
    const img = item.art != null ? make("span", "art art-" + item.art) : make("img");
    img.alt = "";
    img.decoding = "async";
    img.draggable = false;
    if (item.src) img.src = item.src;
    const cap = make("span", "wheel-cap", item.label);
    cap.setAttribute("aria-hidden", "true");
    button.append(img, cap);
    li.append(button);
    list.append(li);
    return { button, img };
  });
  host.replaceChildren(layer, list, mark, hint);

  let W = 0;
  let H = 0;
  let cx = 0;
  let cy = 0;
  let apex = 0;
  let pos = initial;
  let target = initial;
  let vel = 0;
  let raf = 0;
  let last = 0;
  let colors = null;
  let committed = -1;
  let commitTimer = 0;
  let drag = null;
  let moved = false;
  let wheelAcc = 0;
  let live = true;
  const wrap = (k) => ((Math.round(k) % n) + n) % n;
  const index = () => wrap(target);
  const offOf = (k, p) => {
    let off = (k - p) % n;
    if (off > n / 2) off -= n;
    if (off < -n / 2) off += n;
    return off;
  };

  function recolorNow() {
    const style = getComputedStyle(host);
    colors = {
      ink: rgbOf(style.getPropertyValue("--ink").trim(), "#d8d1cc"),
      dim: rgbOf(style.getPropertyValue("--dim").trim(), "#7d8581"),
      accent: rgbOf(style.getPropertyValue("--accent").trim(), "#ff2fb3"),
      paper: style.getPropertyValue("--bg").trim() || "#0c0b0d",
    };
    items.forEach((item, k) => {
      if (item.tile) nodes[k].img.src = paintTile(item.tile, { colors, palettes });
    });
  }

  function sized(canvas) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const cw = W + WHEEL.pad;
    const w = Math.round(cw * dpr);
    const h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const g = canvas.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, WHEEL.pad * dpr, 0);
    g.clearRect(-WHEEL.pad, 0, cw, H);
    return g;
  }

  function drawInk() {
    const g = sized(layer);
    g.strokeStyle = `rgba(${colors.dim},0.3)`;
    g.beginPath();
    g.arc(cx, cy, WHEEL.radius, Math.PI - 1.2, Math.PI + 1.2);
    g.stroke();
  }

  function layout() {
    const rect = host.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    W = rect.width;
    H = rect.height;
    apex = clamp(W * 0.44, 82, 130);
    cx = apex + WHEEL.radius;
    cy = H / 2;
    drawInk();
    place();
    return true;
  }

  function place() {
    if (!W) return;
    const [bw, bh] = WHEEL.box;
    const sel = index();
    for (let k = 0; k < n; k++) {
      const off = offOf(k, pos);
      const a = Math.PI - off * WHEEL.step;
      const far = Math.abs(off * WHEEL.step);
      const { button } = nodes[k];
      if (far > WHEEL.reach) {
        button.style.visibility = "hidden";
        continue;
      }
      const x = cx + Math.cos(a) * WHEEL.radius;
      const y = cy + Math.sin(a) * WHEEL.radius;
      const near = clamp(1 - Math.abs(off), 0, 1);
      const s = WHEEL.small + (1 - WHEEL.small) * near;
      button.style.visibility = "visible";
      button.style.transform = `translate(${Math.round(x - bw / 2)}px, ${Math.round(y - bh / 2)}px) rotate(${((a - Math.PI) * WHEEL.tilt).toFixed(4)}rad) scale(${s.toFixed(4)})`;
      button.style.setProperty("--shade", (k === sel ? 0 : 1 - (0.32 + 0.42 * (1 - far / WHEEL.reach) + 0.26 * near)).toFixed(3));
      button.style.zIndex = String(100 - Math.round(Math.abs(off) * 8));
      nodes[k].x = x;
      nodes[k].y = y;
      nodes[k].s = s;
    }
    mark.style.transform = `translate(${(apex + bw / 2 + 4).toFixed(1)}px, ${(cy - 6).toFixed(1)}px)`;
  }

  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    if (!drag) {
      const w = TAU / WHEEL.response;
      vel += (w * w * (target - pos) - 2 * w * vel) * dt;
      pos += vel * dt;
      if (Math.abs(target - pos) < 0.002 && Math.abs(vel) < 0.01) {
        pos = target;
        vel = 0;
      }
    }
    place();
    if (drag || pos !== target) raf = requestAnimationFrame(frame);
    else last = 0;
  }

  function kick() {
    if (reduced.matches && !drag) {
      pos = target;
      vel = 0;
      place();
      return;
    }
    if (!raf && live) raf = requestAnimationFrame(frame);
  }

  function changed() {
    const k = index();
    nodes.forEach(({ button }, j) => {
      button.setAttribute("aria-selected", String(j === k));
      button.tabIndex = j === k ? 0 : -1;
    });
    onChange?.(items[k], k);
    clearTimeout(commitTimer);
    commitTimer = setTimeout(commit, reduced.matches ? 0 : 170);
  }

  function commit() {
    const k = index();
    if (k === committed) return;
    committed = k;
    const item = items[k];
    onCommit?.(item, k);
  }

  function moveTo(next) {
    if (next === target) return;
    target = next;
    changed();
    kick();
  }

  function step(delta) {
    moveTo(Math.round(target) + delta);
  }

  function select(k, { animate = true } = {}) {
    const next = Math.round(target) + offOf(k, Math.round(target));
    if (!animate) {
      pos = next;
      vel = 0;
    }
    if (next === target) {
      if (!animate) place();
      return;
    }
    target = next;
    changed();
    if (animate) kick();
    else place();
  }

  function centerOf(k = index()) {
    const node = nodes[k];
    const rect = node?.button.getBoundingClientRect();
    return rect && rect.width ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null;
  }

  const onWheel = (event) => {
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? 400 : 1;
    wheelAcc += (Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX) * unit;
    const steps = Math.trunc(wheelAcc / 42);
    if (!steps) return;
    wheelAcc -= steps * 42;
    step(clamp(steps, -3, 3));
  };

  const onDown = (event) => {
    if (event.button !== 0) return;
    drag = { id: event.pointerId, y: event.clientY, from: pos, at: performance.now(), v: 0, lastY: event.clientY, lastAt: performance.now() };
    moved = false;
  };
  const onMove = (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dy = event.clientY - drag.y;
    if (!moved && Math.abs(dy) < 6) return;
    if (!moved) {
      moved = true;
      host.setPointerCapture?.(event.pointerId);
      host.classList.add("is-dragging");
    }
    const now = performance.now();
    const dt = Math.max(1, now - drag.lastAt);
    drag.v = 0.7 * drag.v + 0.3 * ((event.clientY - drag.lastY) / dt) * 1000;
    drag.lastY = event.clientY;
    drag.lastAt = now;
    pos = drag.from - dy / WHEEL.drag;
    vel = 0;
    const near = Math.round(pos);
    if (near !== target) {
      target = near;
      changed();
    }
    kick();
  };
  const onUp = (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const release = drag.v;
    drag = null;
    host.classList.remove("is-dragging");
    if (!moved) return;
    const project = ((release / 1000) * 0.99) / (1 - 0.99);
    const next = Math.round(pos - project / WHEEL.drag);
    vel = -release / WHEEL.drag;
    if (next !== target) {
      target = next;
      changed();
    }
    kick();
  };
  const onClick = (event) => {
    const button = event.target.closest?.(".wheel-item");
    if (!button) return;
    if (moved) {
      event.preventDefault();
      moved = false;
      return;
    }
    select(Number(button.dataset.index));
    onPick?.(items[index()], index());
  };

  host.addEventListener("keydown", event => {
    if (!["j","k","ArrowDown","ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    step(["j","ArrowDown"].includes(event.key) ? 1 : -1);
    nodes[index()].button.focus({preventScroll:true});
  });
  host.addEventListener("wheel", onWheel, { passive: false });
  host.addEventListener("pointerdown", onDown);
  host.addEventListener("pointermove", onMove);
  host.addEventListener("pointerup", onUp);
  host.addEventListener("pointercancel", onUp);
  host.addEventListener("click", onClick);
  const sizeObserver = new ResizeObserver(() => layout());
  sizeObserver.observe(host);

  recolorNow();
  layout();
  changed();
  clearTimeout(commitTimer);
  document.fonts?.ready.then(() => {
    if (!live) return;
    recolorNow();
    drawInk();
  });

  return {
    step,
    select,
    current: () => ({ item: items[index()], index: index() }),
    centerOf,
    focus() {
      nodes[index()]?.button.focus({ preventScroll: true });
    },
    commitNow() {
      clearTimeout(commitTimer);
      commit();
    },
    layout,
    setSrc(k, src) {
      if (nodes[k]) nodes[k].img.src = src;
    },
    recolor() {
      recolorNow();
      drawInk();
    },
    destroy() {
      live = false;
      cancelAnimationFrame(raf);
      clearTimeout(commitTimer);
      sizeObserver.disconnect();
      host.removeEventListener("wheel", onWheel);
    },
  };
}

window.createWheel = createWheel;
})();
