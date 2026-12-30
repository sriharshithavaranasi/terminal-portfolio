(()=>{
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const PACE = { key: [18, 34], enter: 60, line: 14, gap: 70 };
const between = (a, b) => a + Math.random() * (b - a);

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const SVG = "http://www.w3.org/2000/svg";

function glyph(icon, letter) {
  if (!icon?.path) return make("span", "t-glyph", (letter || "?").slice(0, 1));
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", `0 0 ${icon.box || 24} ${icon.box || 24}`);
  svg.setAttribute("class", "t-icon");
  svg.setAttribute("aria-hidden", "true");
  if (icon.credit) svg.dataset.tip = icon.credit;
  const path = document.createElementNS(SVG, "path");
  path.setAttribute("d", icon.path);
  svg.append(path);
  return svg;
}

function fill(parent, segments) {
  for (const segment of segments) {
    if (typeof segment === "string") {
      parent.append(segment);
      continue;
    }
    if (segment.node) {
      parent.append(segment.node());
      continue;
    }
    if (segment.mark) {
      const mark = make("span", `t-mark t-mark-${segment.mark}`);
      mark.setAttribute("role", "img");
      mark.setAttribute("aria-label", segment.label || segment.mark);
      parent.append(mark);
      continue;
    }
    if (!Array.isArray(segment)) {
      parent.append(glyph(segment.icon, segment.letter));
      continue;
    }
    const [text, className, href] = segment;
    if (href) {
      const link = make("a", `md-link${className ? ` ${className}` : ""}`, text);
      link.href = href;
      if (!href.startsWith("#")) {
        link.target = "_blank";
        link.rel = "noopener";
      }
      parent.append(link);
    } else parent.append(make("span", className, text));
  }
}

function row(segments, className = "") {
  const line = make("div", `ln term${className ? ` ${className}` : ""}`);
  const text = make("span", "tx");
  fill(text, segments);
  line.append(text);
  return line;
}

function prompt(cwd, branch) {
  return [[portfolio.identity.terminalUser, "t-user"], ["@dev", "t-host"], " ", [cwd, "t-path"], ...(branch ? [" ", [`(${branch})`, "t-git"]] : [])];
}

function createTerminal(buffer, options) {
  const { onTyping } = options;
  let token = 0;
  async function type(target, text, mine, pace = PACE.key) {
    for (let n = 1; n <= text.length; n++) {
      if (mine !== token) return false;
      target.textContent = text.slice(0, n);
      await sleep(between(...pace));
    }
    return mine === token;
  }


  async function play(spec, mine) {
    const instant = reduced.matches || spec.instant;
    onTyping?.(!instant);
    try {
      for (const block of spec.blocks) {
        if (mine !== token) return;
        buffer.append(row(prompt(spec.cwd, spec.branch), "t-prompt-row"));
        const cmd = make("span", "t-cmd");
        const line = row([["> ", "t-caret"]]);
        line.firstChild.append(cmd);
        buffer.append(line);
        if (instant) cmd.textContent = block.cmd;
        else {
          await sleep(PACE.gap);
          if (!(await type(cmd, block.cmd, mine))) return;
          await sleep(PACE.enter);
          if (mine !== token) return;
        }
        for (const out of block.out || []) {
          if (mine !== token) return;
          buffer.append(row(out.segments, out.className));
          if (!instant) await sleep(PACE.line);
        }
      }
    } finally {
      if (mine === token) onTyping?.(false);
    }
  }
  return {
    show(spec) {
      const mine = ++token;
      buffer.replaceChildren();
      buffer.scrollTop = 0;
      for (const out of spec.head || []) buffer.append(row(out.segments, out.className));
      play(spec, mine);
    },
    destroy() { token++; onTyping?.(false); }
  };
}
window.createTerminal = createTerminal;
})();
