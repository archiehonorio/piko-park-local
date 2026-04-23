// ═══════════════════════════════════════════════════════════
//  PIKO PARK — game.js
//  Game loop, physics, input, state management
// ═══════════════════════════════════════════════════════════

const SPEED = 3;
const PLAYER_R = 16;
const INTERACT_RANGE = 36;
const FPS = 20; // host simulation rate
const FRAME_MS = 1000 / FPS;

const Game = {
  // ── State ───────────────────────────────────────────────
  players: {},       // id → player object
  objects: [],       // current level objects (with runtime state)
  walls: [],
  level: null,
  phase: "lobby",    // lobby | countdown | playing | win | fail | gameover
  tick: 0,
  timeLeft: 0,
  countdown: 3,
  stars: 0,
  currentLevelId: 1,
  levelStars: {},    // levelId → stars
  sequenceProgress: [], // for sequence-switch levels

  // ── Loop handles ───────────────────────────────────────
  _simInterval: null,
  _renderHandle: null,

  // ── Input (local only) ────────────────────────────────
  keys: { up: false, down: false, left: false, right: false, action: false },
  _lastActionState: false,

  // ── Refs ──────────────────────────────────────────────
  canvas: null,
  ctx: null,
  myId: null,
  isHost: false,
  onSendInput: null,    // fn(inputMsg) — sends to host
  onBroadcast: null,    // fn(msg) — host broadcasts to all
  onAddChat: null,

  // ── INIT ──────────────────────────────────────────────
  init(canvas, myId, isHost, onSendInput, onBroadcast, onAddChat) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.myId = myId;
    this.isHost = isHost;
    this.onSendInput = onSendInput;
    this.onBroadcast = onBroadcast;
    this.onAddChat = onAddChat;
    this._bindKeys();
    this._startRenderLoop();
  },

  _bindKeys() {
    const map = {
      ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
      w: "up", s: "down", a: "left", d: "right",
      W: "up", S: "down", A: "left", D: "right",
      " ": "action", e: "action", E: "action",
    };
    window.addEventListener("keydown", (ev) => {
      if (map[ev.key] !== undefined) {
        this.keys[map[ev.key]] = true;
        if (ev.key === " ") ev.preventDefault();
      }
    });
    window.addEventListener("keyup", (ev) => {
      if (map[ev.key] !== undefined) this.keys[map[ev.key]] = false;
    });
  },

  // ── LEVEL LOAD ────────────────────────────────────────
  loadLevel(levelData) {
    this.level = levelData;
    this.walls = levelData.walls || [];
    this.sequenceProgress = [];

    // deep clone objects, add runtime state
    this.objects = (levelData.objects || []).map(obj => ({
      ...obj,
      active: false,
      isOpen: false,
      activated: false,
      allCorrect: false,
      carriers: [],
      _timerPhase: obj.offset || 0,
    }));

    // respawn players at spawn points
    const spawns = levelData.spawnPoints || [];
    let si = 0;
    for (const [id, player] of Object.entries(this.players)) {
      const sp = spawns[si % spawns.length] || { x: 100, y: 240 };
      si++;
      player.x = sp.x;
      player.y = sp.y;
      player.dead = false;
      player.celebrating = false;
      player.isCarrying = false;
      player.moving = false;
      player.facing = "right";
      player.atGoal = false;
    }

    this.timeLeft = levelData.timeLimit || 60;
    this.phase = "countdown";
    this.countdown = 3;
    this.tick = 0;
  },

  addPlayer(id, name, color) {
    this.players[id] = {
      id, name, color,
      x: 100, y: 240,
      vx: 0, vy: 0,
      dead: false,
      celebrating: false,
      isCarrying: null,
      moving: false,
      facing: "right",
      atGoal: false,
      mirrored: false,
    };
  },

  removePlayer(id) {
    delete this.players[id];
  },

  // ── HOST SIMULATION LOOP ──────────────────────────────
  startHostSim() {
    if (this._simInterval) clearInterval(this._simInterval);
    this._simInterval = setInterval(() => this._hostTick(), FRAME_MS);
  },

  stopHostSim() {
    clearInterval(this._simInterval);
    this._simInterval = null;
  },

  _hostTick() {
    if (this.phase === "countdown") {
      this.tick++;
      if (this.tick % FPS === 0) {
        this.countdown--;
        if (this.countdown <= 0) {
          this.phase = "playing";
          this.tick = 0;
          this._broadcastState();
          if (this.onAddChat) this.onAddChat("🎮 GO! " + (this.level?.hint || ""), "system");
        } else {
          this._broadcastState();
        }
      }
      return;
    }

    if (this.phase !== "playing") return;

    this.tick++;

    // process pending inputs
    for (const [id, player] of Object.entries(this.players)) {
      if (player.dead) continue;
      const inp = this._pendingInputs[id] || { up: false, down: false, left: false, right: false, action: false };
      this._movePlayer(player, inp, id);
    }
    this._pendingInputs = {};

    // update timed gates
    for (const obj of this.objects) {
      if (obj.type === "timed-gate") {
        obj._timerPhase = (obj._timerPhase || 0) + 1 / FPS;
        const cycle = (obj.openFor || 3) + (obj.closedFor || 4);
        const phase = obj._timerPhase % cycle;
        obj.isOpen = phase < (obj.openFor || 3);
      }
    }

    // update pressure plates
    for (const obj of this.objects) {
      if (obj.type === "pressure-plate" || obj.type === "bridge-tile") {
        obj.active = false;
      }
    }
    for (const [, player] of Object.entries(this.players)) {
      if (player.dead) continue;
      for (const obj of this.objects) {
        if (obj.type === "pressure-plate") {
          if (this._playerOnObject(player, obj)) obj.active = true;
        }
        if (obj.type === "bridge-tile") {
          // activated by its pressure plate
        }
      }
    }

    // bridge tiles activated by plates
    for (const bt of this.objects.filter(o => o.type === "bridge-tile")) {
      const plate = this.objects.find(o => o.id === bt.activatedBy);
      bt.active = plate ? plate.active : false;
    }

    // gate open states
    for (const obj of this.objects) {
      if (obj.type === "gate") {
        if (obj.openCount) {
          // open when N plates from list are active
          const plateIds = obj.openWhen || [];
          const activeCount = plateIds.filter(pid => {
            const p = this.objects.find(o => o.id === pid);
            return p && p.active;
          }).length;
          obj.isOpen = activeCount >= plateIds.length;
        } else if (obj.openWhen) {
          obj.isOpen = obj.openWhen.every(pid => {
            const p = this.objects.find(o => o.id === pid);
            return p && (p.active || p.activated);
          });
        }
      }
    }

    // color zone check
    for (const zone of this.objects.filter(o => o.type === "color-zone")) {
      const matching = Object.values(this.players).filter(
        p => !p.dead && p.color === zone.playerColor && this._playerInRect(p, zone)
      );
      zone.allCorrect = matching.length > 0;
    }

    // player interaction / actions
    for (const [id, player] of Object.entries(this.players)) {
      if (player.dead) continue;
      const inp = this._lastInputs[id] || {};

      // action: interact with objects
      if (inp.actionJustPressed) {
        this._tryInteract(id, player);
      }

      // danger zone check
      for (const obj of this.objects) {
        if (obj.type === "danger-zone" && this._playerInRect(player, obj)) {
          this._killPlayer(id, player);
        }
      }

      // timed gate collision kill
      for (const obj of this.objects) {
        if ((obj.type === "timed-gate" || obj.type === "gate") && !obj.isOpen) {
          if (this._playerInRect(player, { x: obj.x, y: obj.y, w: obj.w, h: obj.h })) {
            this._killPlayer(id, player);
          }
        }
      }

      // goal zone
      for (const obj of this.objects) {
        if (obj.type === "goal-zone" && this._playerInRect(player, obj)) {
          player.atGoal = true;
        }
      }
    }

    // timer
    if (this.tick % FPS === 0) {
      this.timeLeft--;
      if (this.timeLeft <= 0) {
        this._failLevel("Time's up!");
        return;
      }
    }

    // win check
    if (this._checkWin()) {
      this._winLevel();
      return;
    }

    // broadcast state every tick
    this._broadcastState();
  },

  _pendingInputs: {},
  _lastInputs: {},

  receiveInput(playerId, input) {
    // detect action just pressed
    const prev = this._lastInputs[playerId] || {};
    input.actionJustPressed = input.action && !prev.action;
    this._pendingInputs[playerId] = input;
    this._lastInputs[playerId] = { ...input };
  },

  receiveHostInput(input) {
    // host's own input
    const prev = this._lastInputs[this.myId] || {};
    input.actionJustPressed = input.action && !prev.action;
    this._pendingInputs[this.myId] = input;
    this._lastInputs[this.myId] = { ...input };
  },

  _movePlayer(player, inp, id) {
    const level = this.level;
    const mirrored = player.mirrored;

    let dx = 0, dy = 0;
    const left = mirrored ? inp.right : inp.left;
    const right = mirrored ? inp.left : inp.right;

    if (inp.up)    dy -= SPEED;
    if (inp.down)  dy += SPEED;
    if (left)      dx -= SPEED;
    if (right)     dx += SPEED;

    // normalize diagonal
    if (dx !== 0 && dy !== 0) { dx *= 0.707; dy *= 0.707; }

    player.moving = (dx !== 0 || dy !== 0);
    if (dx < 0) player.facing = "left";
    if (dx > 0) player.facing = "right";

    // carry heavy box
    if (player.isCarrying) {
      const box = this.objects.find(o => o.id === player.isCarrying);
      if (box && box.carriers && box.carriers.length >= (box.requireCarriers || 1)) {
        box.x += dx;
        box.y += dy;
        this._resolveBoxWalls(box);
      }
    }

    // move X
    player.x += dx;
    this._resolvePlayerWalls(player);
    this._resolvePlayerGates(player);

    // move Y
    player.y += dy;
    this._resolvePlayerWalls(player);
    this._resolvePlayerGates(player);

    // boundary clamp
    const W = level.map.width, H = level.map.height;
    player.x = Math.max(PLAYER_R + 20, Math.min(W - PLAYER_R - 20, player.x));
    player.y = Math.max(PLAYER_R + 20, Math.min(H - PLAYER_R - 20, player.y));

    // push normal boxes
    for (const obj of this.objects) {
      if (obj.type === "box" && obj.pushable) {
        this._pushBoxByPlayer(player, obj);
      }
    }
  },

  _resolvePlayerWalls(player) {
    for (const w of this.walls) {
      this._resolveCircleRect(player, w, PLAYER_R);
    }
  },

  _resolvePlayerGates(player) {
    for (const obj of this.objects) {
      if ((obj.type === "gate" || obj.type === "timed-gate") && !obj.isOpen) {
        this._resolveCircleRect(player, { x: obj.x, y: obj.y, w: obj.w, h: obj.h }, PLAYER_R);
      }
      if (obj.type === "bridge-tile" && !obj.active) {
        this._resolveCircleRect(player, { x: obj.x, y: obj.y, w: obj.w, h: obj.h }, PLAYER_R);
      }
    }
  },

  _resolveBoxWalls(box) {
    for (const w of this.walls) {
      // AABB
      const ox = Math.max(w.x, Math.min(w.x + w.w, box.x + box.w / 2)) - (box.x + box.w / 2);
      const oy = Math.max(w.y, Math.min(w.y + w.h, box.y + box.h / 2)) - (box.y + box.h / 2);
      const hw = box.w / 2, hh = box.h / 2;
      if (Math.abs(ox) < hw && Math.abs(oy) < hh) {
        if (Math.abs(ox) < Math.abs(oy)) box.x -= ox * 2;
        else box.y -= oy * 2;
      }
    }
  },

  _resolveCircleRect(circle, rect, r) {
    const cx = circle.x, cy = circle.y;
    const nx = Math.max(rect.x, Math.min(rect.x + rect.w, cx));
    const ny = Math.max(rect.y, Math.min(rect.y + rect.h, cy));
    const dx = cx - nx, dy = cy - ny;
    const dist2 = dx * dx + dy * dy;
    if (dist2 < r * r) {
      const dist = Math.sqrt(dist2) || 0.01;
      const pen = r - dist;
      circle.x += (dx / dist) * pen;
      circle.y += (dy / dist) * pen;
    }
  },

  _pushBoxByPlayer(player, box) {
    // AABB push
    const bCx = box.x + box.w / 2, bCy = box.y + box.h / 2;
    const dx = player.x - bCx, dy = player.y - bCy;
    const hw = box.w / 2 + PLAYER_R, hh = box.h / 2 + PLAYER_R;
    if (Math.abs(dx) < hw && Math.abs(dy) < hh) {
      if (Math.abs(dx) > Math.abs(dy)) {
        box.x += dx > 0 ? -(hw - Math.abs(dx)) : (hw - Math.abs(dx));
      } else {
        box.y += dy > 0 ? -(hh - Math.abs(dy)) : (hh - Math.abs(dy));
      }
      this._resolveBoxWalls(box);
      this._resolveCircleRect(player, { x: box.x, y: box.y, w: box.w, h: box.h }, PLAYER_R);
    }
  },

  _tryInteract(id, player) {
    for (const obj of this.objects) {
      const dist = Math.hypot(player.x - obj.x, player.y - obj.y);

      // sequence switch
      if (obj.type === "sequence-switch" && !obj.activated && dist < INTERACT_RANGE) {
        const expected = this.sequenceProgress.length + 1;
        if (obj.order === expected) {
          obj.activated = true;
          this.sequenceProgress.push(obj.id);
          if (this.onAddChat) this.onAddChat(`✅ Switch ${obj.label || obj.order} activated!`, "system");
          Renderer.addParticle(obj.x, obj.y, "#c77dff");
        } else {
          if (this.onAddChat) this.onAddChat(`❌ Wrong order! Need switch ${expected} first!`, "system");
          // reset
          this.sequenceProgress = [];
          this.objects.filter(o => o.type === "sequence-switch").forEach(s => { s.activated = false; });
        }
        return;
      }

      // heavy box carry
      if (obj.type === "heavy-box") {
        const bDist = Math.hypot(player.x - (obj.x + obj.w / 2), player.y - (obj.y + obj.h / 2));
        if (bDist < INTERACT_RANGE + obj.w / 2) {
          if (player.isCarrying === obj.id) {
            // drop
            player.isCarrying = null;
            obj.carriers = (obj.carriers || []).filter(c => c !== id);
          } else if (!player.isCarrying) {
            // grab
            player.isCarrying = obj.id;
            obj.carriers = [...(obj.carriers || []), id];
          }
          return;
        }
      }
    }
  },

  _playerOnObject(player, obj) {
    const r = PLAYER_R * 0.6;
    return (
      player.x + r > obj.x - 18 && player.x - r < obj.x + 18 &&
      player.y + r > obj.y - 18 && player.y - r < obj.y + 18
    );
  },

  _playerInRect(player, rect) {
    return (
      player.x > rect.x && player.x < rect.x + rect.w &&
      player.y > rect.y && player.y < rect.y + rect.h
    );
  },

  _killPlayer(id, player) {
    if (player.dead) return;
    player.dead = true;
    if (this.onAddChat) this.onAddChat(`💀 ${player.name} hit a hazard!`, "system");
    Renderer.triggerShake(10);
    Renderer.addParticle(player.x, player.y, PLAYER_COLORS[player.color] || "#fff");
    // restart after short delay
    setTimeout(() => {
      if (this.phase === "playing") this._failLevel("A player was eliminated!");
    }, 600);
  },

  _checkWin() {
    const wc = this.level?.winCondition;
    if (!wc) return false;

    const alivePlayers = Object.values(this.players).filter(p => !p.dead);

    switch (wc.type) {
      case "all-plates-active": {
        const targets = wc.targets || [];
        return targets.every(pid => {
          const p = this.objects.find(o => o.id === pid);
          return p && p.active;
        });
      }
      case "box-at-goal": {
        const box = this.objects.find(o => o.id === wc.boxId);
        const goal = this.objects.find(o => o.id === wc.goalId);
        if (!box || !goal) return false;
        const bCx = box.x + box.w / 2, bCy = box.y + box.h / 2;
        return (bCx > goal.x && bCx < goal.x + goal.w && bCy > goal.y && bCy < goal.y + goal.h);
      }
      case "all-at-goal": {
        const goal = this.objects.find(o => o.id === wc.goalId);
        if (!goal) return false;
        return alivePlayers.length > 0 && alivePlayers.every(p => this._playerInRect(p, goal));
      }
      case "sequence-complete": {
        const seq = wc.sequence || [];
        return seq.every(sid => this.sequenceProgress.includes(sid));
      }
      case "color-sort-complete": {
        const zones = this.objects.filter(o => o.type === "color-zone");
        return zones.length > 0 && zones.every(z => z.allCorrect);
      }
      default:
        return false;
    }
  },

  _winLevel() {
    if (this.phase !== "playing") return;
    this.phase = "win";
    this.stopHostSim();

    // celebrate all players
    for (const p of Object.values(this.players)) p.celebrating = true;

    // calc stars
    const pct = this.timeLeft / (this.level?.timeLimit || 60);
    this.stars = pct > 0.7 ? 3 : pct > 0.3 ? 2 : 1;
    this.levelStars[this.currentLevelId] = Math.max(
      this.stars, this.levelStars[this.currentLevelId] || 0
    );

    if (this.onBroadcast) {
      this.onBroadcast({ type: "game-win", stars: this.stars, levelId: this.currentLevelId });
    }
    if (this.onAddChat) this.onAddChat(`🎉 Level complete! ${this.stars}⭐`, "system");
    Renderer.triggerShake(5);
  },

  _failLevel(reason) {
    if (this.phase !== "playing") return;
    this.phase = "fail";
    this.stopHostSim();

    if (this.onBroadcast) this.onBroadcast({ type: "game-fail", reason });
    if (this.onAddChat) this.onAddChat(`💀 ${reason} Restarting…`, "system");
    Renderer.triggerShake(15);
  },

  // ── RECEIVE STATE (guest) ─────────────────────────────
  applyState(state) {
    if (!state) return;
    if (state.players) {
      for (const [id, ps] of Object.entries(state.players)) {
        if (!this.players[id]) {
          this.players[id] = { ...ps };
        } else {
          Object.assign(this.players[id], ps);
        }
      }
      // remove gone players
      for (const id of Object.keys(this.players)) {
        if (!state.players[id]) delete this.players[id];
      }
    }
    if (state.objects) this.objects = state.objects;
    if (state.timeLeft !== undefined) this.timeLeft = state.timeLeft;
    if (state.phase) this.phase = state.phase;
    if (state.countdown !== undefined) this.countdown = state.countdown;
    if (state.stars !== undefined) this.stars = state.stars;
  },

  _broadcastState() {
    if (!this.onBroadcast) return;
    this.onBroadcast({
      type: "state",
      players: this.players,
      objects: this.objects.map(o => ({ ...o })),
      timeLeft: this.timeLeft,
      phase: this.phase,
      countdown: this.countdown,
      stars: this.stars,
      tick: this.tick,
    });
  },

  // ── RENDER LOOP ───────────────────────────────────────
  _startRenderLoop() {
    const loop = () => {
      this._renderHandle = requestAnimationFrame(loop);
      this._renderFrame();
    };
    loop();
  },

  _renderFrame() {
    const canvas = this.canvas;
    const ctx = this.ctx;
    const W = canvas.width, H = canvas.height;

    if (!this.level || this.phase === "lobby") {
      ctx.fillStyle = "#0f1117";
      ctx.fillRect(0, 0, W, H);
      return;
    }

    // render world
    Renderer.render(
      { players: this.players, objects: this.objects },
      this.myId,
      this.level,
      this.tick
    );

    // HUD
    this._drawHUD(ctx, W, H);

    // overlays
    if (this.phase === "countdown" && this.countdown > 0) {
      Renderer.drawCountdown(ctx, W, H, this.countdown);
    } else if (this.phase === "win") {
      Renderer.drawWin(ctx, W, H, this.stars, this.tick);
    } else if (this.phase === "fail") {
      Renderer.drawFail(ctx, W, H);
    }

    // mobile d-pad
    this._drawDpad(ctx, W, H);
  },

  _drawHUD(ctx, W, H) {
    // timer bar
    const pct = this.timeLeft / (this.level?.timeLimit || 60);
    const barW = W - 80;
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.beginPath(); ctx.roundRect(40, 12, barW, 10, 5); ctx.fill();
    const barColor = pct > 0.5 ? "#6bcb77" : pct > 0.25 ? "#ffd93d" : "#ff6b6b";
    ctx.fillStyle = barColor;
    ctx.beginPath(); ctx.roundRect(40, 12, barW * pct, 10, 5); ctx.fill();

    // timer number
    ctx.fillStyle = "#fff";
    ctx.font = `bold 13px 'Nunito', sans-serif`;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(Math.ceil(this.timeLeft) + "s", W - 8, 17);

    // level name
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.beginPath(); ctx.roundRect(6, 6, 160, 22, 6); ctx.fill();
    ctx.fillStyle = "#e8eaf6";
    ctx.font = `bold 11px 'Nunito', sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(`Lv.${this.currentLevelId} ${this.level?.name || ""}`, 12, 17);
  },

  _dpadActive: {},
  _drawDpad(ctx, W, H) {
    if (!this._isMobile()) return;
    const bx = 70, by = H - 100, r = 28;
    const dirs = [
      { key: "up",    x: bx,      y: by - 40, label: "▲" },
      { key: "down",  x: bx,      y: by + 40, label: "▼" },
      { key: "left",  x: bx - 40, y: by,      label: "◀" },
      { key: "right", x: bx + 40, y: by,      label: "▶" },
    ];
    const ax = W - 70, ay = H - 80;
    const action = { key: "action", x: ax, y: ay, label: "E", color: "#ffd93d" };

    ctx.save();
    ctx.globalAlpha = 0.55;
    for (const d of [...dirs, action]) {
      ctx.fillStyle = this._dpadActive[d.key] ? (d.color || "#4d96ff") : "rgba(30,34,52,0.85)";
      ctx.strokeStyle = d.color || "#4d96ff";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = `bold 16px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(d.label, d.x, d.y);
    }
    ctx.restore();
  },

  _isMobile() {
    return window.innerWidth < 700 || "ontouchstart" in window;
  },

  bindMobileDpad(canvas) {
    const bx = 70, r = 28;
    const getDpadPos = (W, H) => ({
      up:     { x: bx,      y: H - 140 },
      down:   { x: bx,      y: H - 60  },
      left:   { x: bx - 40, y: H - 100 },
      right:  { x: bx + 40, y: H - 100 },
      action: { x: W - 70,  y: H - 80  },
    });

    const hitTest = (tx, ty, W, H) => {
      const pos = getDpadPos(W, H);
      for (const [key, p] of Object.entries(pos)) {
        if (Math.hypot(tx - p.x, ty - p.y) < r + 8) return key;
      }
      return null;
    };

    const touches = new Map();

    canvas.addEventListener("touchstart", (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        const key = hitTest(t.clientX, t.clientY, canvas.width, canvas.height);
        if (key) {
          touches.set(t.identifier, key);
          this.keys[key] = true;
          this._dpadActive[key] = true;
        }
      }
    }, { passive: false });

    canvas.addEventListener("touchmove", (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        const oldKey = touches.get(t.identifier);
        const newKey = hitTest(t.clientX, t.clientY, canvas.width, canvas.height);
        if (oldKey !== newKey) {
          if (oldKey) { this.keys[oldKey] = false; this._dpadActive[oldKey] = false; }
          if (newKey) { this.keys[newKey] = true; this._dpadActive[newKey] = true; }
          touches.set(t.identifier, newKey);
        }
      }
    }, { passive: false });

    const endTouch = (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        const key = touches.get(t.identifier);
        if (key) { this.keys[key] = false; this._dpadActive[key] = false; }
        touches.delete(t.identifier);
      }
    };
    canvas.addEventListener("touchend", endTouch, { passive: false });
    canvas.addEventListener("touchcancel", endTouch, { passive: false });
  },

  // ── INPUT SEND (guest) ────────────────────────────────
  startInputLoop(sendFn) {
    if (this._inputInterval) clearInterval(this._inputInterval);
    this._inputInterval = setInterval(() => {
      sendFn({ type: "input", keys: { ...this.keys } });
    }, FRAME_MS);
  },

  stopInputLoop() {
    clearInterval(this._inputInterval);
  },

  destroy() {
    this.stopHostSim();
    this.stopInputLoop();
    if (this._renderHandle) cancelAnimationFrame(this._renderHandle);
  },
};

if (typeof module !== "undefined") module.exports = { Game };
