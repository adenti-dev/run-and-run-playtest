(() => {
  // src/render/primitives.js
  var tau = 2 * Math.PI;
  var neon = {
    cyan: "#00E5FF",
    magenta: "#FF2EC4",
    gold: "#FFD54F",
    crimson: "#FF1E42",
    black: "#05060A",
    indigo: "#0B0F26"
  };
  function line(c, pts, color, width = 2) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
  function alpha(color, a) {
    const strength = Math.max(0, Math.min(1, a)).toFixed(3);
    if (color.startsWith("rgb(")) return color.replace("rgb(", "rgba(").replace(")", "," + strength + ")");
    const hex = color.replace("#", "");
    const n = parseInt(
      hex.length === 3 ? hex.split("").map((v) => v + v).join("") : hex,
      16
    );
    return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + strength + ")";
  }

  // src/render/shatter.js
  var GLASS = 22;
  var SPARKS = 16;
  var LIFE = 0.95;
  function makeRandom(seed) {
    let state = seed >>> 0 || 1;
    return () => {
      state = (state * 1664525 + 1013904223) % 4294967296;
      return state / 4294967296;
    };
  }
  var JOINTS = [
    { kind: "head", at: [7, -39], radius: 6.2, spin: 9 },
    { kind: "torso", at: [2.5, -25.5], a: [0, -19], b: [5, -32], spin: -7 },
    { kind: "arm", at: [10, -33.5], a: [5, -32], b: [15, -35], spin: 13 },
    { kind: "arm", at: [-2, -32], a: [5, -32], b: [-9, -32], spin: -11 },
    { kind: "leg", at: [8.5, -9.5], a: [0, -19], b: [17, 0], spin: 8 },
    { kind: "leg", at: [-9, -9.5], a: [0, -19], b: [-18, 0], spin: -9 },
    { kind: "ribbon", at: [-4, -39.5], a: [7, -40], b: [-15, -39], spin: 15 }
  ];
  function glassPiece(c, x, y, size, rotation, fade, colour) {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    c.beginPath();
    c.moveTo(-size * 0.8, size * 0.22);
    c.lineTo(-size * 0.18, -size * 0.72);
    c.lineTo(size * 0.74, -size * 0.3);
    c.lineTo(size * 0.2, size * 0.66);
    c.closePath();
    const face = c.createLinearGradient(-size, -size, size, size);
    face.addColorStop(0, alpha("#FFFFFF", 0.38 * fade));
    face.addColorStop(0.5, alpha("#CFEFFF", 0.16 * fade));
    face.addColorStop(1, alpha(colour, 0.1 * fade));
    c.fillStyle = face;
    c.fill();
    c.strokeStyle = alpha(colour, 0.75 * fade);
    c.lineWidth = 0.9;
    c.stroke();
    c.beginPath();
    c.moveTo(-size * 0.18, -size * 0.72);
    c.lineTo(size * 0.2, size * 0.66);
    c.strokeStyle = alpha("#FFFFFF", 0.85 * fade);
    c.lineWidth = 0.7;
    c.stroke();
    c.restore();
  }
  function jointPiece(c, joint, x, y, rotation, fade, accent) {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    c.globalAlpha *= fade;
    if (joint.kind === "head") {
      c.beginPath();
      c.arc(0, 0, joint.radius, 0, tau);
      c.fillStyle = "#05060A";
      c.fill();
      c.strokeStyle = alpha(accent, 0.95);
      c.lineWidth = 2.4;
      c.stroke();
      line(c, [[-2, -4], [1, 0], [-1.4, 4]], alpha("#DFFBFF", 0.8), 1);
      line(c, [[-5.2, -1], [-1.6, -0.4]], alpha(neon.crimson, 0.9), 2.2);
    } else if (joint.kind === "ribbon") {
      line(c, [[0, 0], [joint.b[0] - joint.a[0], joint.b[1] - joint.a[1]]], neon.crimson, 2.4);
      line(c, [[0, 0], [joint.b[0] - joint.a[0], joint.b[1] - joint.a[1]]], alpha("#FF6B80", 0.8), 1);
    } else {
      const a = [joint.a[0] - joint.at[0], joint.a[1] - joint.at[1]];
      const b = [joint.b[0] - joint.at[0], joint.b[1] - joint.at[1]];
      c.lineCap = "round";
      c.strokeStyle = alpha(accent, 0.22);
      c.lineWidth = joint.kind === "torso" ? 10 : 6;
      line(c, [a, b], alpha(accent, 0.22), joint.kind === "torso" ? 10 : 6);
      c.strokeStyle = "#070A17";
      c.lineWidth = joint.kind === "torso" ? 6.4 : 4.2;
      line(c, [a, b], "#070A17", joint.kind === "torso" ? 6.4 : 4.2);
      c.strokeStyle = alpha(accent, 0.92);
      c.lineWidth = 1.4;
      line(c, [a, b], alpha(accent, 0.92), 1.4);
    }
    c.restore();
  }
  function drawShatter(c, age, accent = neon.cyan, seed = 7) {
    if (age < 0 || age > LIFE) return;
    const t = Math.min(LIFE, age);
    const fade = Math.max(0, 1 - t / LIFE);
    const random = makeRandom(seed);
    const gravity = 720;
    c.save();
    c.lineJoin = "round";
    c.lineCap = "round";
    for (let i = 0; i < GLASS; i++) {
      const angle = random() * tau;
      const speed = 70 + random() * 330;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed * 0.82 - 55;
      const size = 2.6 + random() * 7;
      const spin = random() * tau + t * (random() - 0.5) * 22;
      const colour = i % 3 === 0 ? neon.crimson : i % 3 === 1 ? neon.cyan : "#BFF7FF";
      const x = vx * t;
      const y = vy * t + gravity * t * t;
      glassPiece(c, x, y, size, spin, fade, colour);
    }
    for (const [i, joint] of JOINTS.entries()) {
      const angle = -Math.PI * 0.5 + (random() - 0.5) * Math.PI * 1.5;
      const speed = 110 + random() * 190;
      const vx = Math.cos(angle) * speed * 0.9;
      const vy = Math.sin(angle) * speed;
      const x = joint.at[0] * fade + vx * t;
      const y = joint.at[1] * fade + vy * t + gravity * 0.72 * t * t;
      const rotation = (random() - 0.5) * 0.6 + t * joint.spin * (i % 2 ? 1 : -1);
      jointPiece(c, joint, x, y, rotation, fade, accent);
    }
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < SPARKS; i++) {
      const angle = random() * tau;
      const speed = 160 + random() * 420;
      const life = 0.35 + random() * 0.4;
      const local = Math.min(1, t / life);
      if (local >= 1) continue;
      const x = Math.cos(angle) * speed * t;
      const y = Math.sin(angle) * speed * t + gravity * 0.5 * t * t;
      const tail = 8 + random() * 14;
      c.strokeStyle = alpha(i % 2 ? "#FFFFFF" : "#8FE9FF", (1 - local) * 0.9);
      c.lineWidth = 0.8 + (1 - local) * 1.2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - Math.cos(angle) * tail * (1 - local), y - Math.sin(angle) * tail * (1 - local));
      c.stroke();
    }
    c.restore();
  }

  // ../unity/Assets/Resources/ObstacleAssembly.json
  var ObstacleAssembly_default = {
    departureSeconds: 1.52,
    solidSeconds: 0.72,
    flashSeconds: 0.3,
    shards: [
      {
        bend: 22,
        delay: 0
      },
      {
        bend: -18,
        delay: 0.06
      },
      {
        bend: 15,
        delay: 0.1
      },
      {
        bend: -24,
        delay: 0.03
      },
      {
        bend: 11,
        delay: 0.14
      },
      {
        bend: -13,
        delay: 0.08
      },
      {
        bend: 19,
        delay: 0.12
      },
      {
        bend: -16,
        delay: 0.05
      },
      {
        bend: 9,
        delay: 0.16
      },
      {
        bend: -21,
        delay: 0.02
      }
    ],
    columns: 6,
    rows: 4
  };

  // src/levels/obstacle-assembly.js
  var assembly = ObstacleAssembly_default;
  function secondsToContact(hazard2, at, speed) {
    return (hazard2.at - hazard2.half - 6 - at) / speed;
  }
  function shardJourney(seconds, delay) {
    const phase = (ObstacleAssembly_default.departureSeconds - seconds) / (ObstacleAssembly_default.departureSeconds - ObstacleAssembly_default.solidSeconds);
    const t = Math.max(0, Math.min(1, (phase - delay) / (1 - delay)));
    return t * t * (3 - 2 * t);
  }

  // ../unity/Assets/Resources/GroundProfiles.json
  var GroundProfiles_default = {
    profiles: [
      {
        id: "obs_01",
        minRound: 1,
        maxRound: 60,
        width: 52,
        height: 39,
        below: 3.4000000000000004,
        points: [
          {
            x: -19.872000000000003,
            y: 0
          },
          {
            x: -12.144000000000002,
            y: 20.240000000000002
          },
          {
            x: -6.808000000000001,
            y: 5.888000000000001
          },
          {
            x: 0,
            y: 27.968000000000004
          },
          {
            x: 6.440000000000001,
            y: 6.072000000000001
          },
          {
            x: 11.96,
            y: 20.240000000000002
          },
          {
            x: 19.688000000000002,
            y: 0
          }
        ],
        half: 19.872000000000003,
        high: 27.968000000000004
      },
      {
        id: "obs_11",
        minRound: 2,
        maxRound: 60,
        width: 44,
        height: 23.6,
        below: 2.8000000000000003,
        points: [
          {
            x: -16.562,
            y: 14.196000000000002
          },
          {
            x: -15.470000000000002,
            y: 15.652000000000003
          },
          {
            x: -12.376000000000001,
            y: 15.652000000000003
          },
          {
            x: -11.284,
            y: 14.196000000000002
          },
          {
            x: -11.102000000000002,
            y: 12.012000000000002
          },
          {
            x: 11.284,
            y: 12.012000000000002
          },
          {
            x: 11.466000000000001,
            y: 14.196000000000002
          },
          {
            x: 12.558000000000002,
            y: 15.652000000000003
          },
          {
            x: 15.288000000000002,
            y: 15.652000000000003
          },
          {
            x: 16.380000000000003,
            y: 14.196000000000002
          }
        ],
        half: 16.562,
        high: 15.652000000000003
      },
      {
        id: "obs_02",
        minRound: 4,
        maxRound: 60,
        width: 48,
        height: 34,
        below: 2.4000000000000004,
        points: [
          {
            x: -17.480000000000004,
            y: 12.696000000000002
          },
          {
            x: -10.856000000000002,
            y: 12.696000000000002
          },
          {
            x: -10.672,
            y: 23.000000000000004
          },
          {
            x: 10.672,
            y: 23.000000000000004
          },
          {
            x: 10.856000000000002,
            y: 12.696000000000002
          },
          {
            x: 17.296000000000003,
            y: 12.696000000000002
          }
        ],
        half: 17.480000000000004,
        high: 23.000000000000004
      },
      {
        id: "obs_09",
        minRound: 5,
        maxRound: 60,
        width: 32,
        height: 34.4,
        below: 3.4000000000000004,
        points: [
          {
            x: -11.904,
            y: 0
          },
          {
            x: 0,
            y: 25.11
          },
          {
            x: 11.904,
            y: 0
          }
        ],
        half: 11.904,
        high: 25.11
      },
      {
        id: "obs_03",
        minRound: 6,
        maxRound: 60,
        width: 22,
        height: 51.2,
        below: 1.8,
        hubX: -0.1,
        hubY: 20.5,
        radius: 2.418,
        axisHalf: 8.463,
        low: 9.619,
        half: 2.5180000000000002,
        high: 31.381
      },
      {
        id: "obs_05",
        minRound: 8,
        maxRound: 60,
        width: 34,
        height: 33.4,
        below: 1.8,
        hubX: -0.2,
        hubY: 14,
        radius: 13.94,
        degreesPerSecond: 90,
        half: 14.139999999999999,
        high: 27.939999999999998
      }
    ]
  };

  // src/levels/ground-obstacles.js
  var groundProfiles = new Map(GroundProfiles_default.profiles.map((profile) => [profile.id, profile]));

  // src/render/obstacle-assembly.js
  var PRISM = [neon.cyan, neon.magenta, neon.gold];
  function bounds(h) {
    const profile = groundProfiles.get(h.id);
    const half = profile ? profile.width / 2 : Math.max(h.half, 18);
    const bottom = profile ? profile.below : -h.low;
    const height = profile ? profile.height : h.high - h.low;
    const pad = profile?.degreesPerSecond ? Math.max(14, half * 0.5) : 6;
    return { half: half + pad, top: bottom - height - pad, bottom: bottom + pad };
  }
  function cell(i, total, box) {
    const columns = 5, rows = Math.ceil(total / columns);
    const column = i % columns, row = Math.floor(i / columns);
    const w = box.half * 2 / columns;
    const h = (box.bottom - box.top) / rows;
    return {
      x: -box.half + column * w,
      y: box.top + row * h,
      w,
      h,
      cx: -box.half + (column + 0.5) * w,
      cy: box.top + (row + 0.5) * h
    };
  }
  function flash(c, box, age) {
    const t = Math.min(1, age / 0.26);
    const fade = 1 - t;
    const cx = 0, cy = (box.top + box.bottom) / 2;
    const reach = Math.max(box.half, (box.bottom - box.top) / 2) * (0.5 + t * 1.9);
    c.save();
    c.globalCompositeOperation = "lighter";
    const burst = c.createRadialGradient(cx, cy, 0, cx, cy, reach);
    burst.addColorStop(0, alpha("#FFFFFF", 0.55 * fade * fade));
    burst.addColorStop(0.35, alpha(neon.cyan, 0.3 * fade * fade));
    burst.addColorStop(1, alpha(neon.magenta, 0));
    c.fillStyle = burst;
    c.beginPath();
    c.arc(cx, cy, reach, 0, tau);
    c.fill();
    c.strokeStyle = alpha(neon.cyan, 0.8 * fade);
    c.lineWidth = 3.2 * fade + 0.6;
    c.beginPath();
    c.ellipse(cx, cy, reach * 0.92, reach * 0.55, 0, 0, tau);
    c.stroke();
    c.strokeStyle = alpha(neon.gold, 0.6 * fade);
    c.lineWidth = 1.6 * fade + 0.4;
    c.beginPath();
    c.ellipse(cx, cy, reach * 0.62, reach * 0.38, 0, 0, tau);
    c.stroke();
    c.restore();
  }
  function drawAssembly(c, hazard2, seconds, reduced, field, ids, rail2, rootX, rootY, drawSolid) {
    const box = bounds(hazard2);
    const shards = assembly.shards;
    if (seconds <= assembly.solidSeconds) {
      drawSolid();
      const age = assembly.solidSeconds - seconds;
      if (!reduced && age >= 0 && age < 0.3) flash(c, box, age);
      return;
    }
    if (seconds >= assembly.departureSeconds) return;
    for (const [i, shard] of shards.entries()) {
      const p = shardJourney(seconds, shard.delay);
      if (p <= 0) continue;
      const point = field.points[ids[i]];
      const wx = point.x - rootX, wy = point.y - rootY;
      const startX = wx * rail2.dx + wy * rail2.dy;
      const startY = -wx * rail2.dy + wy * rail2.dx;
      const target = cell(i, shards.length, box);
      const colour = PRISM[i % PRISM.length];
      const bend = reduced ? 0 : shard.bend * Math.sin(Math.PI * p);
      const cx = startX + (target.cx - startX) * p + bend;
      const cy = startY + (target.cy - startY) * p;
      c.save();
      if (!reduced && p > 0.06 && p < 0.99) {
        const back = shardJourney(seconds + 0.05, shard.delay);
        const bendB = shard.bend * Math.sin(Math.PI * back);
        const bx = startX + (target.cx - startX) * back + bendB;
        const by = startY + (target.cy - startY) * back;
        c.globalCompositeOperation = "lighter";
        c.lineCap = "round";
        c.strokeStyle = alpha(colour, 0.5 * Math.sin(Math.PI * p));
        c.lineWidth = 3.4;
        c.beginPath();
        c.moveTo(bx, by);
        c.lineTo(cx, cy);
        c.stroke();
        c.strokeStyle = alpha("#FFFFFF", 0.35 * Math.sin(Math.PI * p));
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(bx, by);
        c.lineTo(cx, cy);
        c.stroke();
        c.globalCompositeOperation = "source-over";
      }
      const spin = point.tilt - Math.atan2(rail2.dy, rail2.dx) + (reduced ? 0 : p * (i % 2 ? 1.4 : -1.4));
      if (p < 0.86) {
        c.save();
        c.translate(reduced ? startX : cx, reduced ? startY : cy);
        c.rotate(spin);
        c.globalAlpha *= Math.min(1, (0.86 - p) * 3.2) * (0.55 + 0.45 * Math.min(1, p * 4.5));
        c.scale(0.7 + 0.5 * (1 - p), 0.7 + 0.5 * (1 - p));
        const size = point.size * 1.15;
        c.beginPath();
        c.moveTo(-size * 0.72, size * 0.3);
        c.lineTo(-size * 0.12, -size * 0.68);
        c.lineTo(size * 0.7, -size * 0.22);
        c.lineTo(size * 0.16, size * 0.62);
        c.closePath();
        const face = c.createLinearGradient(-size, -size, size, size);
        face.addColorStop(0, alpha("#FFFFFF", 0.8));
        face.addColorStop(0.45, alpha(colour, 0.85));
        face.addColorStop(1, alpha(colour, 0.15));
        c.fillStyle = face;
        c.fill();
        c.strokeStyle = alpha("#FFFFFF", 0.9);
        c.lineWidth = 1.1;
        c.stroke();
        c.beginPath();
        c.moveTo(-size * 0.12, -size * 0.68);
        c.lineTo(size * 0.16, size * 0.62);
        c.strokeStyle = alpha("#FFFFFF", 0.55);
        c.lineWidth = 0.8;
        c.stroke();
        c.restore();
      }
      if (p > 0.24) {
        c.globalAlpha *= Math.min(1, (p - 0.24) * 2.2);
        if (!reduced) c.translate(cx - target.cx, cy - target.cy);
        c.beginPath();
        c.rect(target.x, target.y, target.w, target.h);
        c.clip();
        drawSolid();
      }
      c.restore();
    }
  }

  // src/render/shard-field.js
  function facet(c, size, bright, colour = neon.cyan) {
    c.beginPath();
    c.moveTo(-size * 0.7, size * 0.35);
    c.lineTo(-size * 0.1, -size * 0.64);
    c.lineTo(size * 0.67, -size * 0.23);
    c.lineTo(size * 0.15, size * 0.58);
    c.closePath();
    if (bright) {
      const face = c.createLinearGradient(-size, -size, size, size);
      face.addColorStop(0, alpha("#FFFFFF", 0.85));
      face.addColorStop(0.5, alpha(colour, 0.8));
      face.addColorStop(1, alpha(colour, 0.2));
      c.fillStyle = face;
    } else c.fillStyle = alpha(colour, 0.16);
    c.fill();
    c.strokeStyle = bright ? alpha("#FFFFFF", 0.9) : alpha(colour, 0.45);
    c.lineWidth = bright ? 1.1 : 0.9;
    c.stroke();
  }
  var ShardField = class {
    constructor(count, random = Math.random) {
      const { columns, rows } = assembly;
      this.points = Array.from({ length: columns * rows }, (_, i) => ({
        u: (i % columns + 0.15 + random() * 0.7) / columns,
        v: 0.1 + 0.8 * (Math.floor(i / columns) + 0.15 + random() * 0.7) / rows,
        size: 5 + random() * 5,
        tilt: (random() - 0.5) * 1.2,
        x: 0,
        y: 0,
        alpha: 1,
        colour: PRISM[i % PRISM.length]
      }));
      const deck = this.points.map((_, i) => i);
      this.picks = Array.from({ length: count }, (_, h) => {
        const selected = [];
        for (let i = 0; i < assembly.shards.length; i++) {
          const index = Math.floor(random() * (deck.length - (h ? assembly.shards.length : 0)));
          selected.push(deck.splice(index, 1)[0]);
        }
        deck.push(...selected);
        return selected;
      });
    }
    draw(c, run, left, top, width, height) {
      const drift = run.time * 0.35;
      for (const [i, point] of this.points.entries()) {
        point.x = left + width * (point.u - 0.045 * Math.sin(left / (width * 0.25) + i * 0.18 + drift * 1e-3));
        point.y = top + height * (point.v - 0.045 * Math.sin(top / (height * 0.25) + i * 0.18));
        point.alpha = 1;
      }
      for (const [h, hazard2] of run.course.hazards.entries()) {
        if (hazard2.seg !== run.segmentIndex) continue;
        const seconds = secondsToContact(hazard2, run.at, run.course.speed);
        if (seconds >= assembly.departureSeconds || seconds <= assembly.solidSeconds - 1) continue;
        for (const [i, id] of this.picks[h].entries()) {
          if (shardJourney(seconds, assembly.shards[i].delay) <= 0) continue;
          const fade = Math.max(0, Math.min(1, (assembly.solidSeconds - seconds - 0.3) / 0.7));
          this.points[id].alpha = Math.min(this.points[id].alpha, fade);
        }
      }
      for (const point of this.points) {
        if (point.alpha <= 0) continue;
        c.save();
        c.translate(point.x, point.y);
        c.rotate(point.tilt + Math.sin(run.time * 0.7 + point.size) * 0.12);
        c.globalAlpha *= 0.58 * point.alpha;
        facet(c, point.size, false, point.colour);
        c.restore();
      }
    }
  };

  // <stdin>
  var W = 520;
  var H = 300;
  function panel(title, draw) {
    const wrap = document.createElement("figure");
    const c = document.createElement("canvas");
    c.width = W * 2;
    c.height = H * 2;
    c.style.width = W + "px";
    c.style.height = H + "px";
    c.style.display = "block";
    c.style.background = "#070A18";
    const ctx = c.getContext("2d");
    ctx.scale(2, 2);
    draw(ctx);
    const cap = document.createElement("figcaption");
    cap.textContent = title;
    cap.style.color = "#CFEFFF";
    cap.style.font = "12px ui-monospace, monospace";
    cap.style.margin = "4px 0 12px";
    wrap.append(c, cap);
    wrap.style.margin = "0";
    return wrap;
  }
  for (const [i, age] of [0.12, 0.32, 0.6].entries()) {
    const fig = panel("shatter t=" + age + "s", (c) => {
      c.translate(W / 2, H * 0.74);
      c.scale(2.3, 2.3);
      drawShatter(c, age, "#00E5FF", 21);
    });
    document.body.append(fig);
  }
  var rail = { x: 0, y: 0, dx: 1, dy: 0, length: 2e3 };
  var hazard = { seg: 0, at: 300, kind: "tower", half: 10, low: 0, high: 90 };
  for (const [i, seconds] of [1.35, 1, 0.6].entries()) {
    const fig = panel("assembly " + seconds + "s to contact", (c) => {
      const field = new ShardField(1, () => 0.5);
      for (const [k, p] of field.points.entries()) {
        p.x = 30 + k % 6 * 78 + k % 3 * 10;
        p.y = W / 2 + 18 + Math.floor(k / 6) * 46;
      }
      c.translate(W / 2, H * 0.82 - 40);
      c.scale(1, 1);
      drawAssembly(c, hazard, seconds, false, field, field.picks[0], rail, 0, 0, () => {
        c.beginPath();
        c.moveTo(-10, 0);
        c.lineTo(0, -90);
        c.lineTo(10, 0);
        c.closePath();
        c.fillStyle = "#05060A";
        c.fill();
        c.strokeStyle = "#FF2EC4";
        c.lineWidth = 2;
        c.stroke();
      });
    });
    document.body.append(fig);
  }
})();
