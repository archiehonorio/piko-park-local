// ═══════════════════════════════════════════════════════════
//  PIKO PARK — scale.js
//  Coordinate scaling: all level coords are in 800×500 space.
//  This file patches Renderer and Game to auto-scale to canvas.
// ═══════════════════════════════════════════════════════════

// We use a virtual coordinate system of 800×500.
// The canvas can be any size — we scale everything proportionally.

const VIRT_W = 800;
const VIRT_H = 500;

// Patch Renderer.render to apply a scale transform
const _origRender = Renderer.render.bind(Renderer);
Renderer.render = function(gameState, myId, level, tick) {
  const { ctx, canvas } = this;
  if (!canvas) return;
  const scaleX = canvas.width  / VIRT_W;
  const scaleY = canvas.height / VIRT_H;
  ctx.save();
  ctx.scale(scaleX, scaleY);
  _origRender(gameState, myId, level, tick);
  ctx.restore();

  // Re-draw HUD at native resolution (no scale)
  this._drawHUDNative(ctx, canvas.width, canvas.height, gameState, level);
};

// Separate HUD drawing at native res
Renderer._drawHUDNative = function(ctx, W, H, gameState, level) {};

// Patch drawCountdown/Win/Fail to use canvas size
const _origCountdown = Renderer.drawCountdown.bind(Renderer);
Renderer.drawCountdown = function(ctx, W, H, num) {
  _origCountdown(ctx, W, H, num);
};

// Patch Game._drawHUD to scale timer bar
const _origDrawHUD = Game._drawHUD.bind(Game);
Game._drawHUD = function(ctx, W, H) {
  const pct = this.timeLeft / (this.level?.timeLimit || 60);
  const barW = W - 80;
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.beginPath(); ctx.roundRect(40, 10, barW, 10, 5); ctx.fill();
  const barColor = pct > 0.5 ? "#6bcb77" : pct > 0.25 ? "#ffd93d" : "#ff6b6b";
  ctx.fillStyle = barColor;
  ctx.beginPath(); ctx.roundRect(40, 10, barW * pct, 10, 5); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = `bold 13px 'Nunito', sans-serif`;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillText(Math.ceil(this.timeLeft) + "s", W - 8, 15);
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.beginPath(); ctx.roundRect(6, 4, 180, 22, 6); ctx.fill();
  ctx.fillStyle = "#e8eaf6";
  ctx.font = `bold 11px 'Nunito', sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText(`Lv.${this.currentLevelId} ${this.level?.name || ""}`, 12, 15);
};

// Patch Game._renderFrame to apply scale for world, then native for HUD/overlays
const _origRenderFrame = Game._renderFrame.bind(Game);
Game._renderFrame = function() {
  const canvas = this.canvas;
  const ctx = this.ctx;
  if (!canvas || !ctx) return;
  const W = canvas.width, H = canvas.height;

  if (!this.level || this.phase === "lobby") {
    ctx.fillStyle = "#0f1117";
    ctx.fillRect(0, 0, W, H);
    return;
  }

  const scaleX = W / VIRT_W;
  const scaleY = H / VIRT_H;

  // Draw world (scaled)
  ctx.save();
  ctx.scale(scaleX, scaleY);
  Renderer.updateParticles();
  ctx.save();
  ctx.translate(Renderer.shakeX / scaleX, Renderer.shakeY / scaleY);
  Renderer._drawFloor(this.level, VIRT_W, VIRT_H, this.tick);
  for (const obj of this.objects) {
    Renderer._drawObject(obj, { players: this.players, objects: this.objects }, this.tick, this.level);
  }
  for (const p of this.particles || []) {
    ctx.save();
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const players = Object.values(this.players || {}).sort((a, b) => a.y - b.y);
  for (const p of players) {
    Renderer._drawPlayer(p, this.myId, this.tick);
  }
  Renderer._drawWalls(this.level);
  ctx.restore();
  ctx.restore();

  // HUD at native res
  this._drawHUD(ctx, W, H);

  // Overlays at native res
  if (this.phase === "countdown" && this.countdown > 0) {
    Renderer.drawCountdown(ctx, W, H, this.countdown);
  } else if (this.phase === "win") {
    Renderer.drawWin(ctx, W, H, this.stars, this.tick);
  } else if (this.phase === "fail") {
    Renderer.drawFail(ctx, W, H);
  }

  // Mobile d-pad
  this._drawDpad(ctx, W, H);

  this.tick++;
};

// Patch _movePlayer mobile dpad: input from canvas touch coords
// (already handled in bindMobileDpad using canvas clientX/Y)

// Patch player interaction to use virtual coords for touch
// The canvas touch coords need scaling too — patch getClientPos
Game._getVirtPos = function(clientX, clientY) {
  const rect = this.canvas.getBoundingClientRect();
  const scaleX = VIRT_W / rect.width;
  const scaleY = VIRT_H / rect.height;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
};

console.log("[Piko Park] scale.js loaded — virtual 800×500 coordinate system active");
