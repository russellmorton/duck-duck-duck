// Canvas drawings: the river and its banks, the duck, and everything that floats down.
// The river is seen from above; the duck faces up the screen, swimming away from you.

const TAU = Math.PI * 2;
const INK = "#1d2b4f";

// Christmas: snowy banks, Christmas trees, presents, snowmen and candy canes, snow on the rocks and
// logs, a Santa hat on the duck and on the hippos, and a candy-striped lip on the ramps.
// Halloween: an autumn river with orange trees, jack-o'-lanterns, friendly ghosts and sweets on the banks,
// fallen leaves on the rocks, a pumpkin on the logs, a witch's hat on the duck and on the hippos, and an
// orange-and-purple lip on the ramps.
let xmas = false, spooky = false;
export function setLook(look) { xmas = look === "christmas"; spooky = look === "halloween"; }
const line = u => Math.max(2, u * .035);

// A repeatable 0..1 from any number, so the banks look the same each time they scroll past.
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// A lumpy round shape, for rocks, bushes and treetops.
function blob(c, r, seed, n = 8) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, rr = r * (.82 + hash(seed * 31 + i) * .3);
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr * .9]);
  }
  const mid = i => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
  c.beginPath();
  c.moveTo(...mid(0));
  for (let i = 1; i <= n; i++) c.quadraticCurveTo(pts[i % n][0], pts[i % n][1], ...mid(i));
  c.closePath();
}

export function drawStar(c, x, y, r, rot, col) {
  c.save();
  c.translate(x, y); c.rotate(rot);
  c.beginPath();
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * .45 : r, a = i * Math.PI / 5; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  c.closePath(); c.fillStyle = col; c.fill();
  c.restore();
}

// ---------- the river and its banks ----------
const TILE = 1.4;   // lanes of bank per scenery slot

export function drawRiver(c, L, scroll, T) {
  const { W, H, u, left, right, rw, duckY } = L;
  const at = y => scroll + (duckY - y) / u;          // screen y → lanes along the river
  const yOf = w => duckY - (w - scroll) * u;         // and back
  const edge = (w, side) => (side < 0 ? left : right) + (Math.sin(w * 1.9 + side) * .05 + Math.sin(w * .63 + side * 2) * .05) * u;

  c.fillStyle = xmas ? "#eef6fb" : spooky ? "#8a9d45" : "#74c14d";
  c.fillRect(0, 0, W, H);

  const shore = side => { const pts = []; for (let y = -12; y <= H + 24; y += 12) pts.push([edge(at(y), side), y]); return pts; };
  const lft = shore(-1), rgt = shore(1);
  const trace = (pts, join) => pts.forEach(([x, y], i) => i || join ? c.lineTo(x, y) : c.moveTo(x, y));
  c.lineJoin = c.lineCap = "round";
  // sand along the water's edge
  c.strokeStyle = xmas ? "#cfe5f2" : spooky ? "#e6b56e" : "#f2d78a"; c.lineWidth = u * .34;
  for (const pts of [lft, rgt]) { c.beginPath(); trace(pts); c.stroke(); }
  // the water
  const g = c.createLinearGradient(left, 0, right, 0);
  if (xmas) { g.addColorStop(0, "#7ccdf2"); g.addColorStop(.5, "#3d97d8"); g.addColorStop(1, "#7ccdf2"); }
  else if (spooky) { g.addColorStop(0, "#6aa6e8"); g.addColorStop(.5, "#3f78cc"); g.addColorStop(1, "#6aa6e8"); }
  else { g.addColorStop(0, "#66c8f6"); g.addColorStop(.5, "#3aa3e6"); g.addColorStop(1, "#66c8f6"); }
  c.fillStyle = g;
  c.beginPath(); trace(lft); trace(rgt.slice().reverse(), true); c.closePath(); c.fill();
  c.strokeStyle = "rgba(220,245,255,.9)"; c.lineWidth = Math.max(3, u * .06);
  for (const pts of [lft, rgt]) { c.beginPath(); trace(pts); c.stroke(); }

  // ripples on the water
  c.strokeStyle = "#fff"; c.lineWidth = Math.max(1.5, u * .03);
  for (let i = Math.floor(at(H + 20) / .7); i <= Math.ceil(at(-20) / .7); i++) {
    const x = left + (.08 + .84 * hash(i * 3.1 + .5)) * rw, y = yOf((i + hash(i * 7.7 + 1.3)) * .7);
    const len = u * (.16 + .14 * hash(i * 1.9));
    c.globalAlpha = .35 + .2 * Math.sin(T * 2 + i);
    c.beginPath(); c.moveTo(x - len, y); c.quadraticCurveTo(x, y - len * .5, x + len, y); c.stroke();
  }
  c.globalAlpha = 1;

  // things on the banks, set back from the water so they never cover it
  // (drawn from the top of the screen down, so things nearer the bottom stand in front)
  const room = left;
  for (let i = Math.ceil(at(-u * 2) / TILE); i >= Math.floor(at(H + u * 2) / TILE); i--) for (const side of [-1, 1]) {
    const h = n => hash(i * 17.3 + side * 5.1 + n * 1.7);
    const y = yOf((i + h(1)) * TILE), what = h(3);
    const place = r => { const back = r + u * .2 + h(2) * Math.max(0, room - 2 * r - u * .4); return side < 0 ? left - back : right + back; };
    const big = u * (.45 + h(4) * .25), small = u * .22;
    if (xmas) {
      if (what < .35 && room > 2 * big + u * .3) firTree(c, place(big * .8), y, big, h(5));
      else if (what < .55 && h(5) > .5 && room > 2 * small * 1.4 + u * .4) snowman(c, place(small * 1.4), y, small * 1.4);
      else if (what < .55 && room > 2 * small + u * .4) bush(c, place(small * 1.3), y, small * 1.3, h(5));
      else if (what < .8 && room > 2 * small + u * .3) presents(c, place(small), y, small, h(5));
      else if (room > u * .5) candyCane(c, place(small * .5), y, small * .9, h(5));
    }
    else if (spooky) {
      if (what < .35 && room > 2 * big + u * .3) tree(c, place(big), y, big, h(5));
      else if (what < .5 && room > 2 * small * 1.3 + u * .4) ghost(c, place(small * 1.3), y, small * 1.3, T, h(5));
      else if (what < .75 && room > 2 * small * 1.2 + u * .3) pumpkins(c, place(small * 1.2), y, small * 1.2, h(5));
      else if (room > u * .5) sweets(c, place(small * .6), y, small * .7, h(5));
    }
    else if (what < .35 && room > 2 * big + u * .3) tree(c, place(big), y, big, h(5));
    else if (what < .55 && room > 2 * small + u * .4) bush(c, place(small * 1.3), y, small * 1.3, h(5));
    else if (what < .8 && room > 2 * small + u * .3) flowers(c, place(small), y, small, h(5));
    else if (room > u * .5) tuft(c, place(small * .6), y, small * .6);
    if (h(6) < .45) {
      const w = (i + h(7)) * TILE;
      reeds(c, edge(w, side) + side * u * .1, yOf(w), u * .3, T, h(8));
    }
  }
}

function tree(c, x, y, r, h) {
  c.save(); c.translate(x, y);
  c.fillStyle = "rgba(30,70,20,.25)"; c.beginPath(); c.arc(r * .2, r * .3, r, 0, TAU); c.fill();
  blob(c, r, h * 100, 9);
  const [leaf, light] = spooky ? (h > .5 ? ["#e8742a", "#f59a3c"] : ["#c9472b", "#e8642f"]) : ["#3f9a3a", "#5cb84a"];
  c.fillStyle = leaf; c.fill(); c.strokeStyle = INK; c.lineWidth = Math.max(2, r * .07); c.stroke();
  c.translate(-r * .25, -r * .25); blob(c, r * .5, h * 100 + 5, 7); c.fillStyle = light; c.fill();
  if (h > .55 && !spooky) {
    c.fillStyle = "#ff5a4e";
    for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(Math.cos(k * 1.7 + h * 9) * r * .55 + r * .25, Math.sin(k * 1.7 + h * 9) * r * .5 + r * .25, r * .1, 0, TAU); c.fill(); }
  }
  c.restore();
}
function bush(c, x, y, r, h) {
  c.save(); c.translate(x, y);
  blob(c, r, h * 50, 7);
  c.fillStyle = "#4fa844"; c.fill(); c.strokeStyle = INK; c.lineWidth = Math.max(1.5, r * .1); c.stroke();
  c.translate(-r * .2, -r * .25); blob(c, r * .45, h * 50 + 3, 6); c.fillStyle = xmas ? "#fff" : "#6cc35a"; c.fill();
  if (xmas) {
    c.fillStyle = "#e8312f";
    for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(r * (.45 + k * .12), r * (.5 - (k % 2) * .12), r * .12, 0, TAU); c.fill(); }
  }
  c.restore();
}
function flowers(c, x, y, s, h) {
  const cols = ["#ff6b9d", "#ffffff", "#ffd23f", "#b48cff"];
  for (let k = 0; k < 3; k++) {
    const fx = x + (hash(h * 9 + k) - .5) * s * 2, fy = y + (hash(h * 7 + k * 3) - .5) * s * 1.6, r = s * .28;
    c.fillStyle = cols[(k + (h * 4 | 0)) % cols.length];
    for (let p = 0; p < 5; p++) { const a = p / 5 * TAU; c.beginPath(); c.arc(fx + Math.cos(a) * r, fy + Math.sin(a) * r, r * .75, 0, TAU); c.fill(); }
    c.fillStyle = "#ffb000"; c.beginPath(); c.arc(fx, fy, r * .6, 0, TAU); c.fill();
  }
}
function tuft(c, x, y, s) {
  c.strokeStyle = "#4e9e36"; c.lineWidth = Math.max(1.5, s * .18); c.lineCap = "round";
  c.beginPath();
  for (const dx of [-.5, 0, .5]) { c.moveTo(x + dx * s * .6, y + s * .3); c.lineTo(x + dx * s * 1.2, y - s * .5); }
  c.stroke();
}
// A little jack-o'-lantern, seen from above and a bit in front: a round orange pumpkin with a smiley face.
function jack(c, x, y, s, h) {
  c.save(); c.translate(x, y);
  c.lineWidth = Math.max(1.5, s * .08); c.strokeStyle = INK;
  c.fillStyle = "rgba(60,50,20,.2)"; c.beginPath(); c.ellipse(s * .1, s * .5, s * .6, s * .15, 0, 0, TAU); c.fill();
  c.fillStyle = "#ff8a1f";
  c.beginPath(); c.ellipse(0, 0, s * .62, s * .5, 0, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = "#d9661a"; c.lineWidth = Math.max(1, s * .05);
  for (const k of [-.28, .28]) { c.beginPath(); c.ellipse(k * s, 0, s * .16, s * .46, 0, 0, TAU); c.stroke(); }
  c.fillStyle = "#4e8a2e"; c.strokeStyle = INK; c.lineWidth = Math.max(1.5, s * .07);
  c.beginPath(); c.roundRect(-s * .07, -s * .66, s * .14, s * .2, s * .04); c.fill(); c.stroke();
  // a friendly face, glowing yellow
  c.fillStyle = "#ffe066";
  for (const side of [-1, 1]) { c.beginPath(); c.moveTo(side * s * .22, -s * .2); c.lineTo(side * s * .32, -s * .02); c.lineTo(side * s * .12, -s * .02); c.closePath(); c.fill(); }
  c.beginPath(); c.moveTo(-s * .3, s * .1); c.quadraticCurveTo(0, s * .42, s * .3, s * .1); c.quadraticCurveTo(0, s * .24, -s * .3, s * .1); c.fill();
  if (h > .5) { c.fillStyle = "#ff8a1f"; c.fillRect(-s * .04, s * .16, s * .08, s * .07); }
  c.restore();
}
function pumpkins(c, x, y, s, h) {
  jack(c, x - s * .25, y - s * .1, s * .8, h);
  if (h > .4) jack(c, x + s * .45, y + s * .25, s * .55, 1 - h);
}
// A friendly little ghost, bobbing about and waving.
function ghost(c, x, y, s, T, h) {
  c.save(); c.translate(x, y + Math.sin(T * 2 + h * 9) * s * .08);
  c.fillStyle = "rgba(60,50,20,.18)"; c.beginPath(); c.ellipse(0, s * .75, s * .4, s * .1, 0, 0, TAU); c.fill();
  c.lineWidth = Math.max(1.5, s * .08); c.strokeStyle = INK; c.lineJoin = "round";
  c.beginPath(); c.moveTo(-s * .4, s * .45); c.lineTo(-s * .4, -s * .1); c.arc(0, -s * .1, s * .4, Math.PI, 0);
  c.lineTo(s * .4, s * .45);
  for (let k = 0; k < 4; k++) { const x0 = s * .4 - k * s * .2; c.quadraticCurveTo(x0 - s * .1, s * (k % 2 ? .52 : .3), x0 - s * .2, s * .45); }
  c.closePath(); c.fillStyle = "#fff"; c.fill(); c.stroke();
  // a waving arm
  c.beginPath(); c.ellipse(s * .45, -s * .02 + Math.sin(T * 5 + h * 7) * s * .05, s * .14, s * .08, -.6, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = INK;
  for (const side of [-1, 1]) { c.beginPath(); c.ellipse(side * s * .14, -s * .12, s * .06, s * .09, 0, 0, TAU); c.fill(); }
  c.beginPath(); c.ellipse(0, s * .08, s * .07, s * .06, 0, 0, TAU); c.fill();
  c.fillStyle = "rgba(255,120,150,.6)";
  for (const side of [-1, 1]) { c.beginPath(); c.arc(side * s * .25, s * .02, s * .05, 0, TAU); c.fill(); }
  c.restore();
}
// Wrapped sweets lying in the grass.
function sweets(c, x, y, s, h) {
  const cols = ["#ff6b9d", "#9b5de5", "#ffd23f", "#7ddc5a", "#ff8a1f"];
  for (let k = 0; k < 2; k++) {
    c.save();
    c.translate(x + (k ? s * .5 : -s * .3), y + (k ? s * .3 : -s * .2)); c.rotate((hash(h * 11 + k) - .5) * 1.6);
    c.lineWidth = Math.max(1, s * .07); c.strokeStyle = INK; c.lineJoin = "round";
    c.fillStyle = cols[(k + (h * 5 | 0)) % cols.length];
    for (const side of [-1, 1]) { c.beginPath(); c.moveTo(side * s * .2, 0); c.lineTo(side * s * .5, -s * .18); c.lineTo(side * s * .5, s * .18); c.closePath(); c.fill(); c.stroke(); }
    c.beginPath(); c.ellipse(0, 0, s * .26, s * .2, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = "rgba(255,255,255,.6)"; c.beginPath(); c.ellipse(-s * .08, -s * .07, s * .08, s * .05, 0, 0, TAU); c.fill();
    c.restore();
  }
}
// Autumn leaves drifting down over everything, for Halloween.
export function drawLeaves(c, W, H, T) {
  c.save();
  const cols = ["#e8742a", "#c9472b", "#f2b13a", "#9c5a2a"];
  const n = Math.round(Math.min(26, W * H / 40000));
  for (let i = 0; i < n; i++) {
    const r = 5 + hash(i * 3.3) * 4, fall = 30 + r * 5;
    const y = (hash(i * 5.7) * (H + 40) + T * fall) % (H + 40) - 20;
    const x = hash(i * 9.1) * W + Math.sin(T * (.7 + hash(i) * .5) + i) * 26;
    c.save(); c.translate(x, y); c.rotate(T * (1 + hash(i * 4.4)) + i);
    c.globalAlpha = .85;
    c.fillStyle = cols[i % cols.length];
    c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * .9, 0, 0, r); c.quadraticCurveTo(-r * .9, 0, 0, -r); c.fill();
    c.strokeStyle = "rgba(29,43,79,.45)"; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -r); c.lineTo(0, r); c.stroke();
    c.restore();
  }
  c.restore();
}
// A witch's hat: a wide brim and a tall bent point, purple with an orange band, the tip leaning off at `flop`.
function witchHat(c, x, y, r, flop, lw = Math.max(1.5, r * .1)) {
  c.save(); c.translate(x, y);
  c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = c.lineCap = "round";
  c.beginPath(); c.ellipse(0, 0, r * 1.05, r * .28, 0, 0, TAU); c.fillStyle = "#5b3a8c"; c.fill(); c.stroke();
  const tx = Math.sin(flop) * r * 1.3, ty = -Math.cos(flop) * r * 1.3 - r * .3;
  c.beginPath(); c.moveTo(-r * .55, -r * .05);
  c.quadraticCurveTo(-r * .35, -r * .9, tx, ty);
  c.quadraticCurveTo(r * .2, -r * .6, r * .55, -r * .05);
  c.closePath(); c.fillStyle = "#7b4fc0"; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-r * .52, -r * .12); c.quadraticCurveTo(0, -r * .02, r * .52, -r * .12); c.lineTo(r * .48, -r * .32); c.quadraticCurveTo(0, -r * .22, -r * .48, -r * .32); c.closePath();
  c.fillStyle = "#ff8a1f"; c.fill(); c.stroke();
  drawStar(c, r * .02, -r * .24, r * .1, -Math.PI / 2, "#ffd23f");
  c.restore();
}

// A Christmas tree, standing up: three green tiers with snow on the tips, baubles, and a star.
function firTree(c, x, y, r, h) {
  c.save(); c.translate(x, y);
  c.fillStyle = "rgba(60,100,140,.18)"; c.beginPath(); c.ellipse(r * .15, r * .95, r * .75, r * .2, 0, 0, TAU); c.fill();
  c.lineWidth = Math.max(2, r * .07); c.strokeStyle = INK; c.lineJoin = "round";
  c.fillStyle = "#8a5a2b"; c.beginPath(); c.rect(-r * .13, r * .55, r * .26, r * .35); c.fill(); c.stroke();
  const tiers = [[r * .7, r * .8, r * .1], [r * .55, r * .3, -r * .45], [r * .4, -r * .2, -r * .95]];   // half-width, bottom, top
  for (const [hw, bot, top] of tiers) {
    c.beginPath(); c.moveTo(-hw, bot); c.lineTo(0, top); c.lineTo(hw, bot); c.closePath();
    c.fillStyle = "#2f8a3e"; c.fill(); c.stroke();
    // snow along the bottom edge
    c.beginPath(); c.moveTo(-hw, bot);
    for (let k = 0; k <= 4; k++) c.quadraticCurveTo(-hw + (k - .5) * hw / 2, bot + (k % 2 ? r * .1 : -r * .02), -hw + k * hw / 2, bot);
    c.lineTo(hw * .7, bot - r * .1); c.lineTo(-hw * .7, bot - r * .1); c.closePath();
    c.fillStyle = "#fff"; c.fill();
  }
  const cols = ["#ff5a4e", "#ffd23f", "#4fc3ff", "#ff6b9d"];
  [[-.3, .55], [.25, .65], [0, .1], [-.2, -.25], [.18, -.05], [.05, -.6]].forEach(([bx, by], k) => {
    c.beginPath(); c.arc(bx * r, by * r, r * .09, 0, TAU); c.fillStyle = cols[(k + (h * 4 | 0)) % cols.length]; c.fill();
  });
  drawStar(c, 0, -r * 1.02, r * .2, -Math.PI / 2, "#ffd23f");
  c.restore();
}
function snowman(c, x, y, s) {
  c.save(); c.translate(x, y);
  c.lineWidth = Math.max(1.5, s * .08); c.strokeStyle = INK;
  c.fillStyle = "rgba(60,100,140,.18)"; c.beginPath(); c.ellipse(s * .1, s * .62, s * .55, s * .14, 0, 0, TAU); c.fill();
  c.fillStyle = "#fff";
  c.beginPath(); c.arc(0, s * .25, s * .45, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.arc(0, -s * .4, s * .32, 0, TAU); c.fill(); c.stroke();
  // scarf, eyes, carrot nose, buttons
  c.fillStyle = "#e8312f"; c.beginPath(); c.roundRect(-s * .3, -s * .16, s * .6, s * .14, s * .05); c.fill();
  c.beginPath(); c.roundRect(s * .1, -s * .1, s * .13, s * .3, s * .05); c.fill();
  c.fillStyle = INK;
  for (const side of [-1, 1]) { c.beginPath(); c.arc(side * s * .11, -s * .47, s * .045, 0, TAU); c.fill(); }
  for (const by of [.15, .38]) { c.beginPath(); c.arc(0, s * by, s * .05, 0, TAU); c.fill(); }
  c.fillStyle = "#ff8a1f"; c.beginPath(); c.moveTo(0, -s * .42); c.lineTo(s * .3, -s * .36); c.lineTo(0, -s * .32); c.closePath(); c.fill();
  c.restore();
}
function presents(c, x, y, s, h) {
  const cols = [["#e8312f", "#ffd23f"], ["#2f8a3e", "#ff5a6e"], ["#4fc3ff", "#ffffff"], ["#b48cff", "#ffd23f"]];
  for (let k = 0; k < 2; k++) {
    const [box, ribbon] = cols[(k + (h * 4 | 0)) % cols.length];
    const w = s * (k ? .7 : .95), px = x + (k ? s * .45 : -s * .25), py = y + (k ? s * .2 : -s * .1);
    c.save(); c.translate(px, py); c.rotate((hash(h * 13 + k) - .5) * .4);
    c.lineWidth = Math.max(1.5, s * .08); c.strokeStyle = INK;
    c.beginPath(); c.roundRect(-w / 2, -w / 2, w, w, w * .1); c.fillStyle = box; c.fill(); c.stroke();
    c.fillStyle = ribbon; c.fillRect(-w * .09, -w / 2, w * .18, w); c.fillRect(-w / 2, -w * .09, w, w * .18);
    for (const side of [-1, 1]) { c.beginPath(); c.ellipse(side * w * .16, -w / 2, w * .16, w * .09, side * .5, 0, TAU); c.fill(); c.stroke(); }
    c.restore();
  }
}
function candyCane(c, x, y, s, h) {
  c.save(); c.translate(x, y); if (h > .5) c.scale(-1, 1);
  c.lineCap = "round";
  const path = () => { c.beginPath(); c.moveTo(0, s * .6); c.lineTo(0, -s * .3); c.arc(s * .2, -s * .3, s * .2, Math.PI, 0); };
  path(); c.strokeStyle = INK; c.lineWidth = s * .26; c.stroke();
  path(); c.strokeStyle = "#fff"; c.lineWidth = s * .17; c.stroke();
  c.setLineDash([s * .1, s * .12]); path(); c.strokeStyle = "#e8312f"; c.stroke();
  c.restore();
}
// Snow falling over everything. Each flake has its own speed and sway; it doesn't need to be the same each time.
export function drawSnow(c, W, H, T) {
  c.save();
  c.fillStyle = "#fff";
  const n = Math.round(Math.min(90, W * H / 14000));
  for (let i = 0; i < n; i++) {
    const r = 1.5 + hash(i * 3.3) * 2.5, fall = 25 + r * 12;
    const y = (hash(i * 5.7) * (H + 20) + T * fall) % (H + 20) - 10;
    const x = hash(i * 9.1) * W + Math.sin(T * (.6 + hash(i) * .6) + i) * 14;
    c.globalAlpha = .55 + hash(i * 2.1) * .35;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  c.restore();
}
function reeds(c, x, y, s, T, h) {
  c.lineCap = "round";
  for (let k = 0; k < 3; k++) {
    const bx = x + (k - 1) * s * .3, sway = Math.sin(T * 1.6 + h * 10 + k) * s * .08, top = y - s * (.7 + hash(h * 5 + k) * .4);
    c.strokeStyle = "#3f8f2f"; c.lineWidth = Math.max(1.5, s * .1);
    c.beginPath(); c.moveTo(bx, y); c.quadraticCurveTo(bx, (y + top) / 2, bx + sway, top); c.stroke();
    c.fillStyle = "#8a5a2b"; c.beginPath(); c.ellipse(bx + sway, top + s * .12, s * .08, s * .2, 0, 0, TAU); c.fill();
  }
}

// ---------- things in the river ----------
// White water swirling round whatever is sticking out of the river.
function foam(c, rx, ry, T) {
  c.save();
  c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = Math.max(2, ry * .12); c.lineCap = "round";
  c.setLineDash([ry * .35, ry * .25]); c.lineDashOffset = -T * ry;
  c.beginPath(); c.ellipse(0, ry * .1, rx * (1.15 + Math.sin(T * 3) * .03), ry * 1.18, 0, 0, TAU); c.stroke();
  c.restore();
}

// o: { kind, seed, hit, hitAt }. Something that has just been bumped wobbles for a moment.
export function drawThing(c, o, x, y, u, T) {
  const wob = o.hitAt != null && o.kind !== "ramp" ? Math.max(0, 1 - (T - o.hitAt) / .6) : 0;
  c.save();
  c.translate(x + Math.sin(T * 40) * wob * u * .06, y);
  c.lineJoin = "round"; c.lineCap = "round";
  if (o.kind === "rock") rock(c, u, o.seed, T);
  else if (o.kind === "log") log(c, u, o.seed, T);
  else if (o.kind === "hippo") hippo(c, u, T + o.seed * 9, o.hitAt != null);
  else ramp(c, u, T, o.hit);
  c.restore();
}

function rock(c, u, seed, T) {
  const r = u * .34;
  foam(c, r, r * .9, T);
  blob(c, r, seed * 1000, 9);
  c.fillStyle = "#98a3b6"; c.fill(); c.strokeStyle = INK; c.lineWidth = line(u); c.stroke();
  if (xmas) { c.save(); c.translate(-r * .12, -r * .2); blob(c, r * .6, seed * 1000 + 3, 8); c.fillStyle = "#fff"; c.fill(); c.restore(); return; }
  if (spooky) {
    // a couple of fallen leaves on top
    c.save(); c.translate(-r * .22, -r * .25); blob(c, r * .42, seed * 1000 + 3, 7); c.fillStyle = "#c8d0dd"; c.fill(); c.restore();
    for (const [lx, ly, a, col] of [[.15, -.1, .6, "#e8742a"], [-.25, .2, -.8, "#c9472b"]]) {
      c.save(); c.translate(lx * r, ly * r); c.rotate(a + seed * 3);
      c.beginPath(); c.moveTo(0, -r * .22); c.quadraticCurveTo(r * .2, 0, 0, r * .22); c.quadraticCurveTo(-r * .2, 0, 0, -r * .22);
      c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = line(u) * .5; c.stroke();
      c.restore();
    }
    return;
  }
  c.save(); c.translate(-r * .22, -r * .25); blob(c, r * .42, seed * 1000 + 3, 7); c.fillStyle = "#c8d0dd"; c.fill(); c.restore();
  c.fillStyle = "#6fae4a"; c.beginPath(); c.ellipse(r * .35, r * .32, r * .22, r * .12, .4, 0, TAU); c.fill();
}

function log(c, u, seed, T) {
  const len = u * 1.55, th = u * .38;
  foam(c, len * .5, th * .72, T);
  c.lineWidth = line(u); c.strokeStyle = INK;
  c.beginPath(); c.roundRect(-len / 2, -th / 2, len, th, th * .3); c.fillStyle = "#a3683a"; c.fill(); c.stroke();
  c.strokeStyle = "#7a4a26"; c.lineWidth = line(u) * .8;
  for (const [k, y] of [[0, -.22], [1, 0], [2, .22]]) {
    const a = -.36 + hash(seed * 50 + k) * .2;
    c.beginPath(); c.moveTo(len * a, th * y); c.lineTo(len * (a + .3 + hash(seed * 70 + k) * .2), th * y); c.stroke();
  }
  for (const side of [-1, 1]) {
    c.beginPath(); c.ellipse(side * len / 2, 0, th * .22, th * .5, 0, 0, TAU);
    c.fillStyle = "#f0cf98"; c.fill(); c.strokeStyle = INK; c.lineWidth = line(u); c.stroke();
    c.beginPath(); c.ellipse(side * len / 2, 0, th * .1, th * .26, 0, 0, TAU); c.strokeStyle = "#c9995a"; c.lineWidth = line(u) * .7; c.stroke();
  }
  if (xmas) {
    // snow along the top, and a sprig of holly
    c.beginPath(); c.moveTo(-len * .44, -th * .5);
    for (let k = 0; k <= 6; k++) c.quadraticCurveTo(-len * .44 + (k - .5) * len * .88 / 6, -th * (hash(seed * 30 + k) > .5 ? .15 : .25), -len * .44 + k * len * .88 / 6, -th * .5);
    c.lineTo(len * .44, -th * .62); c.lineTo(-len * .44, -th * .62); c.closePath();
    c.fillStyle = "#fff"; c.fill();
    c.save(); c.translate(len * .12, -th * .45);
    for (const side of [-1, 1]) {
      c.beginPath(); c.ellipse(side * th * .17, -th * .05, th * .19, th * .09, side * .4, 0, TAU);
      c.fillStyle = "#2f8a3e"; c.fill(); c.strokeStyle = INK; c.lineWidth = line(u) * .6; c.stroke();
    }
    c.fillStyle = "#e8312f";
    for (const [bx, by] of [[-.05, .02], [.06, .03], [0, -.07]]) { c.beginPath(); c.arc(bx * th, by * th, th * .07, 0, TAU); c.fill(); }
    c.restore();
    return;
  }
  if (spooky) { jack(c, len * .12, -th * .55, th * .7, seed); return; }
  // a little leaf growing out of the log
  c.save(); c.translate(len * .12, -th * .5); c.rotate(-.6);
  c.beginPath(); c.ellipse(0, -th * .18, th * .1, th * .2, 0, 0, TAU); c.fillStyle = "#6cc35a"; c.fill(); c.strokeStyle = INK; c.lineWidth = line(u) * .6; c.stroke();
  c.restore();
}

// A sleepy hippo with just its head out of the water. Bump it and it wakes up.
function hippo(c, u, t, awake) {
  const s = u * .36, body = "#a596dc";
  foam(c, s * 1.05, s * 1.05, t);
  c.translate(0, Math.sin(t * 2) * s * .04);
  c.lineWidth = line(u); c.strokeStyle = INK;
  for (const side of [-1, 1]) {
    c.beginPath(); c.ellipse(side * s * .55, -s * .78, s * .17, s * .2, 0, 0, TAU); c.fillStyle = body; c.fill(); c.stroke();
    c.beginPath(); c.ellipse(side * s * .55, -s * .76, s * .08, s * .1, 0, 0, TAU); c.fillStyle = "#ff9cc0"; c.fill();
  }
  c.beginPath(); c.ellipse(0, -s * .25, s * .72, s * .62, 0, 0, TAU); c.fillStyle = body; c.fill(); c.stroke();
  c.beginPath(); c.ellipse(0, s * .38, s * .88, s * .5, 0, 0, TAU); c.fillStyle = "#bfb2ee"; c.fill(); c.stroke();
  c.fillStyle = INK;
  for (const side of [-1, 1]) { c.beginPath(); c.ellipse(side * s * .32, s * .38, s * .09, s * .12, 0, 0, TAU); c.fill(); }
  for (const side of [-1, 1]) {
    const ex = side * s * .32, ey = -s * .35;
    if (awake) {
      c.beginPath(); c.arc(ex, ey, s * .17, 0, TAU); c.fillStyle = "#fff"; c.fill(); c.stroke();
      c.beginPath(); c.arc(ex, ey + s * .03, s * .08, 0, TAU); c.fillStyle = INK; c.fill();
    } else {
      c.beginPath(); c.arc(ex, ey, s * .13, .15 * Math.PI, .85 * Math.PI); c.stroke();
    }
  }
  if (xmas) santaHat(c, -s * .05, -s * .72, s * .55, .5);
  if (spooky) witchHat(c, -s * .05, -s * .62, s * .5, .45);
  if (!awake) {
    c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = Math.max(1.5, s * .05);
    for (const k of [0, .5]) {
      const p = (t * .5 + k) % 1;
      c.globalAlpha = 1 - p;
      c.font = `800 ${s * (.4 + p * .25)}px "Baloo 2", system-ui, sans-serif`;
      c.strokeText("z", s * .75 + p * s * .4, -s * .9 - p * s * .8);
      c.fillText("z", s * .75 + p * s * .4, -s * .9 - p * s * .8);
    }
    c.globalAlpha = 1;
  }
}

// A floating wooden ramp, lower end towards the duck, with a glow round it so it's easy to spot.
function ramp(c, u, T, used) {
  const w = u * .8, h = u * .95, top = -h / 2, bot = h / 2;
  c.translate(0, Math.sin(T * 3) * u * .015);
  if (!used) {
    const p = (T * .9) % 1;
    c.save();
    c.globalAlpha = .6 * (1 - p); c.strokeStyle = "#fff6a0"; c.lineWidth = u * .06;
    c.beginPath(); c.ellipse(0, 0, w * (.65 + p * .35), h * (.6 + p * .35), 0, 0, TAU); c.stroke();
    c.restore();
  }
  // its shadow on the water, cast by the raised far end
  c.fillStyle = "rgba(20,60,110,.28)";
  c.beginPath(); c.moveTo(-w * .45, bot); c.lineTo(w * .45, bot); c.lineTo(w * .5 + u * .14, top + u * .1); c.lineTo(-w * .5 + u * .14, top + u * .1); c.closePath(); c.fill();
  // the deck
  const g = c.createLinearGradient(0, bot, 0, top);
  g.addColorStop(0, "#ffb347"); g.addColorStop(1, "#ffe08f");
  c.beginPath(); c.moveTo(-w * .45, bot); c.lineTo(w * .45, bot); c.lineTo(w * .5, top); c.lineTo(-w * .5, top); c.closePath();
  c.fillStyle = g; c.fill(); c.strokeStyle = INK; c.lineWidth = line(u); c.stroke();
  c.strokeStyle = "#d98a2b"; c.lineWidth = line(u) * .7;
  for (let k = 1; k < 5; k++) { const y = bot - h * k / 5, ww = w * (.45 + .05 * k / 5); c.beginPath(); c.moveTo(-ww, y); c.lineTo(ww, y); c.stroke(); }
  // arrows pointing the way
  for (const y of [h * .18, -h * .16]) {
    c.beginPath(); c.moveTo(-w * .22, y + u * .09); c.lineTo(0, y - u * .07); c.lineTo(w * .22, y + u * .09);
    c.strokeStyle = "#fff"; c.lineWidth = u * .11; c.stroke();
    c.strokeStyle = "#e8412c"; c.lineWidth = u * .06; c.stroke();
  }
  // the lip at the top, and floats at the bottom corners
  c.beginPath(); c.roundRect(-w * .52, top - u * .06, w * 1.04, u * .1, u * .03); c.fillStyle = xmas ? "#e8312f" : spooky ? "#ff8a1f" : "#c4681c"; c.fill();
  if (xmas || spooky) {
    c.save(); c.clip(); c.fillStyle = xmas ? "#fff" : "#7b4fc0";
    for (let k = -6; k <= 6; k++) { const sx = k * w * .1; c.beginPath(); c.moveTo(sx, top + u * .04); c.lineTo(sx + w * .05, top + u * .04); c.lineTo(sx + w * .1, top - u * .06); c.lineTo(sx + w * .05, top - u * .06); c.closePath(); c.fill(); }
    c.restore();
    c.beginPath(); c.roundRect(-w * .52, top - u * .06, w * 1.04, u * .1, u * .03);
  }
  c.strokeStyle = INK; c.lineWidth = line(u); c.stroke();
  for (const side of [-1, 1]) {
    c.beginPath(); c.arc(side * w * .47, bot - u * .02, u * .085, 0, TAU); c.fillStyle = "#ff5a4e"; c.fill(); c.stroke();
    c.beginPath(); c.arc(side * w * .47, bot - u * .02, u * .035, 0, TAU); c.fillStyle = "#fff"; c.fill();
  }
}

// ---------- the duck ----------
// o: { t, tilt, lift (0 on the water, 1 at the top of a jump), spin, flap (0..1), hurt, blink, alpha }
export function drawDuck(c, x, y, u, o = {}) {
  const s = u * .62, lift = o.lift || 0, k = 1 + lift * .55, Y = "#ffd93b", WING = "#f5b800";
  c.save();
  if (lift > 0) {
    const sh = 1 - lift * .25;
    c.fillStyle = "rgba(20,60,110,.3)";
    c.beginPath(); c.ellipse(x + lift * u * .18, y + s * .15, s * .48 * sh, s * .55 * sh, 0, 0, TAU); c.fill();
  } else {
    c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = Math.max(2, s * .05);
    c.beginPath(); c.ellipse(x, y + s * .2, s * (.62 + Math.sin(o.t * 4) * .03), s * .6, 0, 0, TAU); c.stroke();
  }
  c.translate(x, y - lift * u * .4);
  c.rotate((o.tilt || 0) + (o.spin || 0));
  c.scale(k, k);
  c.globalAlpha = o.alpha ?? 1;
  c.lineWidth = line(u); c.strokeStyle = INK; c.lineJoin = "round"; c.lineCap = "round";
  // tail
  c.beginPath(); c.moveTo(-s * .2, s * .55); c.quadraticCurveTo(0, s * 1.02, s * .2, s * .55); c.fillStyle = Y; c.fill(); c.stroke();
  // wings
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side * s * .36, s * .12); c.rotate(side * (.2 + (o.flap || 0) * 1.1));
    c.beginPath(); c.ellipse(side * s * .1, s * .05, s * .17, s * .34, 0, 0, TAU); c.fillStyle = WING; c.fill(); c.stroke();
    c.restore();
  }
  // body
  c.beginPath(); c.ellipse(0, s * .18, s * .46, s * .54, 0, 0, TAU); c.fillStyle = Y; c.fill(); c.stroke();
  // beak, then the head over its root
  c.beginPath(); c.ellipse(0, -s * .7, s * .17, s * .12, 0, 0, TAU); c.fillStyle = "#ff8a1f"; c.fill(); c.stroke();
  c.beginPath(); c.arc(0, -s * .36, s * .32, 0, TAU); c.fillStyle = Y; c.fill(); c.stroke();
  if (xmas) duckHat(c, s, line(u));
  if (spooky) { c.save(); c.translate(-s * .12, -s * .6); c.rotate(-.35); witchHat(c, 0, 0, s * .3, .7, line(u) * .75); c.restore(); }
  // eyes
  for (const side of [-1, 1]) {
    const ex = side * s * .13, ey = -s * .44, r = s * .075;
    if (o.hurt) {
      c.lineWidth = line(u) * .8;
      c.beginPath(); c.moveTo(ex - r, ey - r); c.lineTo(ex + r, ey + r); c.moveTo(ex + r, ey - r); c.lineTo(ex - r, ey + r); c.stroke();
    } else if (o.blink) {
      c.lineWidth = line(u) * .8;
      c.beginPath(); c.moveTo(ex - r, ey); c.lineTo(ex + r, ey); c.stroke();
    } else {
      c.fillStyle = INK; c.beginPath(); c.arc(ex, ey, r, 0, TAU); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.arc(ex - r * .3, ey - r * .35, r * .35, 0, TAU); c.fill();
    }
  }
  c.fillStyle = "rgba(255,120,150,.6)";
  for (const side of [-1, 1]) { c.beginPath(); c.arc(side * s * .24, -s * .3, s * .055, 0, TAU); c.fill(); }
  c.restore();
}

// The duck's Santa hat: the same hat as the hippo's, worn at a jaunty angle on the side of its head.
function duckHat(c, s, lw) {
  c.save(); c.translate(-s * .22, -s * .56); c.rotate(-.8);
  santaHat(c, 0, 0, s * .26, .8, lw * .75);
  c.restore();
}
// A Santa hat: a white furry brim, a red cap, and the floppy tip with its bobble flopping off at `flop`
// (an angle: 0 points straight up the screen, positive leans to the right).
function santaHat(c, x, y, r, flop, lw = Math.max(1.5, r * .1)) {
  c.save(); c.translate(x, y);
  c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = c.lineCap = "round";
  const tx = Math.sin(flop) * r * 1.1, ty = -Math.cos(flop) * r * 1.1 - r * .2;
  c.beginPath(); c.moveTo(-r * .8, 0);
  c.quadraticCurveTo(-r * .55, -r * .95, tx, ty);
  c.quadraticCurveTo(r * .55, -r * .45, r * .8, 0);
  c.closePath(); c.fillStyle = "#e8312f"; c.fill(); c.stroke();
  c.beginPath(); c.roundRect(-r * .9, -r * .14, r * 1.8, r * .34, r * .17); c.fillStyle = "#fff"; c.fill(); c.stroke();
  c.beginPath(); c.arc(tx, ty, r * .2, 0, TAU); c.fill(); c.stroke();
  c.restore();
}
