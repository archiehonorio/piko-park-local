// ═══════════════════════════════════════════════════════════
//  PIKO PARK — renderer.js
//  All canvas rendering: players, objects, UI overlays
// ═══════════════════════════════════════════════════════════

const PLAYER_COLORS = {
  red:    "#ff6b6b",
  blue:   "#4d96ff",
  green:  "#6bcb77",
  yellow: "#ffd93d",
  purple: "#c77dff",
  orange: "#f77f00",
  pink:   "#ff85a1",
  cyan:   "#06d6a0",
};
const PLAYER_COLOR_KEYS = Object.keys(PLAYER_COLORS);

const Renderer = {
  canvas: null,
  ctx: null,
  camX: 0, camY: 0,
  shake: 0,
  shakeX: 0, shakeY: 0,
  particles: [],

  init(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
  },

  triggerShake(amount = 8) {
    this.shake = amount;
  },

  addParticle(x, y, color, type = "pop") {
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.5;
      const speed = 2 + Math.random() * 3;
      this.particles.push({
        x, y, color, type,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        size: 4 + Math.random() * 4,
      });
    }
  },

  updateParticles() {
    this.particles = this.particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.15;
      p.life -= 0.04;
      return p.life > 0;
    });

    if (this.shake > 0) {
      this.shakeX = (Math.random() - 0.5) * this.shake * 2;
      this.shakeY = (Math.random() - 0.5) * this.shake * 2;
      this.shake *= 0.85;
      if (this.shake < 0.5) { this.shake = 0; this.shakeX = 0; this.shakeY = 0; }
    }
  },

  render(gameState, myId, level, tick) {
    if (!gameState || !level) return;
    const { ctx, canvas } = this;
    const W = canvas.width, H = canvas.height;

    this.updateParticles();

    ctx.save();
    ctx.translate(this.shakeX, this.shakeY);

    // ── Background
    ctx.fillStyle = level.bgColor || "#0f1117";
    ctx.fillRect(0, 0, W, H);

    // ── Floor grid
    this._drawFloor(level, W, H, tick);

    // ── Objects (below players)
    for (const obj of gameState.objects) {
      this._drawObject(obj, gameState, tick, level);
    }

    // ── Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // ── Players
    const players = Object.values(gameState.players || {});
    players.sort((a, b) => a.y - b.y); // depth sort
    for (const p of players) {
      this._drawPlayer(p, myId, tick);
    }

    // ── Walls
    this._drawWalls(level);

    ctx.restore();
  },

  _drawFloor(level, W, H, tick) {
    const { ctx } = this;
    ctx.fillStyle = level.floorColor || "#1a1d27";
    ctx.fillRect(20, 20, W - 40, H - 40);

    // subtle grid
    ctx.strokeStyle = "rgba(255,255,255,0.03)";
    ctx.lineWidth = 1;
    const gs = 40;
    for (let x = 20; x < W - 20; x += gs) {
      ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x, H - 20); ctx.stroke();
    }
    for (let y = 20; y < H - 20; y += gs) {
      ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(W - 20, y); ctx.stroke();
    }
  },

  _drawWalls(level) {
    const { ctx } = this;
    for (const w of level.walls) {
      // wall body
      ctx.fillStyle = "#0a0c14";
      ctx.fillRect(w.x, w.y, w.w, w.h);
      // wall top highlight
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(w.x, w.y, w.w, 3);
      // wall border
      ctx.strokeStyle = "rgba(255,255,255,0.1)";
      ctx.lineWidth = 1;
      ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);
    }
  },

  _drawObject(obj, gameState, tick, level) {
    const { ctx } = this;
    const t = tick / 60;

    switch (obj.type) {
      case "pressure-plate": {
        const active = obj.active;
        const pulse = active ? 0 : Math.sin(t * 2) * 0.15 + 0.85;
        const color = active ? "#6bcb77" : "#ffd93d";
        ctx.save();
        ctx.globalAlpha = pulse;
        // plate base
        ctx.fillStyle = active ? "rgba(107,203,119,0.3)" : "rgba(255,217,61,0.15)";
        ctx.beginPath();
        ctx.roundRect(obj.x - 20, obj.y - 20, 40, 40, 8);
        ctx.fill();
        // plate ring
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(obj.x - 18, obj.y - 18, 36, 36, 6);
        ctx.stroke();
        // label
        if (obj.label) {
          ctx.fillStyle = color;
          ctx.font = `bold 14px 'Nunito', sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(obj.label, obj.x, obj.y);
        }
        ctx.restore();
        break;
      }

      case "gate":
      case "timed-gate": {
        if (obj.isOpen) break;
        const glow = Math.sin(t * 3) * 0.3 + 0.7;
        ctx.save();
        ctx.fillStyle = obj.type === "timed-gate"
          ? `rgba(6,214,160,${0.8 * glow})`
          : `rgba(255,107,107,${0.8 * glow})`;
        ctx.fillRect(obj.x, obj.y, obj.w, obj.h);
        ctx.strokeStyle = obj.type === "timed-gate" ? "#06d6a0" : "#ff6b6b";
        ctx.lineWidth = 2;
        ctx.strokeRect(obj.x, obj.y, obj.w, obj.h);
        // stripes
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        const stripeW = 8;
        for (let s = 0; s < Math.max(obj.w, obj.h); s += stripeW * 2) {
          if (obj.w > obj.h) {
            ctx.fillRect(obj.x + s, obj.y, stripeW, obj.h);
          } else {
            ctx.fillRect(obj.x, obj.y + s, obj.w, stripeW);
          }
        }
        ctx.restore();
        break;
      }

      case "box":
      case "heavy-box": {
        const isHeavy = obj.type === "heavy-box";
        const carriers = obj.carriers || [];
        ctx.save();
        if (carriers.length > 0) {
          ctx.shadowColor = obj.color || "#ffd93d";
          ctx.shadowBlur = 12;
        }
        ctx.fillStyle = obj.color || "#ffd93d";
        ctx.fillRect(obj.x, obj.y, obj.w, obj.h);
        // shine
        ctx.fillStyle = "rgba(255,255,255,0.25)";
        ctx.fillRect(obj.x + 4, obj.y + 4, obj.w - 8, 6);
        // border
        ctx.strokeStyle = "rgba(0,0,0,0.4)";
        ctx.lineWidth = 2;
        ctx.strokeRect(obj.x, obj.y, obj.w, obj.h);
        // heavy icon
        if (isHeavy) {
          ctx.fillStyle = "rgba(0,0,0,0.5)";
          ctx.font = "16px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("📦", obj.x + obj.w / 2, obj.y + obj.h / 2);
          // carrier count indicator
          ctx.fillStyle = carriers.length >= (obj.requireCarriers || 2) ? "#6bcb77" : "#ff6b6b";
          ctx.font = `bold 10px 'Nunito', sans-serif`;
          ctx.fillText(`${carriers.length}/${obj.requireCarriers || 2}`, obj.x + obj.w / 2, obj.y - 8);
        }
        ctx.restore();
        break;
      }

      case "goal-zone": {
        const pulse = Math.sin(t * 2.5) * 0.2 + 0.8;
        ctx.save();
        ctx.globalAlpha = pulse;
        const grad = ctx.createLinearGradient(obj.x, obj.y, obj.x + obj.w, obj.y + obj.h);
        grad.addColorStop(0, "rgba(107,203,119,0.3)");
        grad.addColorStop(1, "rgba(77,150,255,0.2)");
        ctx.fillStyle = grad;
        ctx.fillRect(obj.x, obj.y, obj.w, obj.h);
        ctx.strokeStyle = "#6bcb77";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(obj.x, obj.y, obj.w, obj.h);
        ctx.setLineDash([]);
        // label
        ctx.fillStyle = "#6bcb77";
        ctx.font = `bold 13px 'Nunito', sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(obj.label || "EXIT", obj.x + obj.w / 2, obj.y + obj.h / 2);
        ctx.restore();
        break;
      }

      case "danger-zone": {
        const flicker = Math.sin(t * 5) * 0.15 + 0.85;
        ctx.save();
        ctx.globalAlpha = flicker;
        ctx.fillStyle = "rgba(255,107,107,0.25)";
        ctx.fillRect(obj.x, obj.y, obj.w, obj.h);
        ctx.strokeStyle = "#ff6b6b";
        ctx.lineWidth = 2;
        ctx.strokeRect(obj.x, obj.y, obj.w, obj.h);
        // ⚡ warning stripes
        ctx.fillStyle = "rgba(255,107,107,0.15)";
        for (let s = 0; s < Math.max(obj.w, obj.h); s += 16) {
          ctx.fillRect(obj.x + s, obj.y, 8, obj.h);
        }
        ctx.fillStyle = "#ff6b6b";
        ctx.font = "18px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("⚡", obj.x + obj.w / 2, obj.y + obj.h / 2);
        ctx.restore();
        break;
      }

      case "color-zone": {
        const isCorrect = obj.allCorrect;
        const pulse = Math.sin(t * 2) * 0.15 + 0.85;
        ctx.save();
        ctx.globalAlpha = isCorrect ? 1 : pulse * 0.7;
        ctx.fillStyle = obj.color + "44";
        ctx.fillRect(obj.x, obj.y, obj.w, obj.h);
        ctx.strokeStyle = obj.color;
        ctx.lineWidth = isCorrect ? 3 : 2;
        if (!isCorrect) ctx.setLineDash([6, 4]);
        ctx.strokeRect(obj.x, obj.y, obj.w, obj.h);
        ctx.setLineDash([]);
        ctx.fillStyle = obj.color;
        ctx.font = `bold 12px 'Nunito', sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(obj.playerColor?.toUpperCase() || "", obj.x + obj.w / 2, obj.y + obj.h / 2);
        if (isCorrect) {
          ctx.font = "16px sans-serif";
          ctx.fillText("✓", obj.x + obj.w / 2, obj.y + 14);
        }
        ctx.restore();
        break;
      }

      case "sequence-switch": {
        const isActive = obj.activated;
        const color = isActive ? "#6bcb77" : "#c77dff";
        const size = 22;
        ctx.save();
        ctx.fillStyle = isActive ? "rgba(107,203,119,0.3)" : "rgba(199,125,255,0.2)";
        ctx.beginPath();
        ctx.arc(obj.x, obj.y, size, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(obj.x, obj.y, size, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.font = `bold 14px 'Nunito', sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(obj.label || obj.order, obj.x, obj.y);
        if (isActive) {
          ctx.fillStyle = "#6bcb77";
          ctx.font = "10px sans-serif";
          ctx.fillText("✓", obj.x + size - 4, obj.y - size + 4);
        }
        ctx.restore();
        break;
      }

      case "bridge-tile": {
        const isActive = obj.active;
        ctx.save();
        if (isActive) {
          ctx.fillStyle = "rgba(255,133,161,0.7)";
          ctx.strokeStyle = "#ff85a1";
        } else {
          ctx.fillStyle = "rgba(255,133,161,0.08)";
          ctx.strokeStyle = "rgba(255,133,161,0.2)";
        }
        ctx.lineWidth = 1.5;
        ctx.fillRect(obj.x, obj.y, obj.w, obj.h);
        ctx.strokeRect(obj.x, obj.y, obj.w, obj.h);
        ctx.restore();
        break;
      }

      case "mirror-zone": {
        ctx.save();
        ctx.fillStyle = "rgba(199,125,255,0.05)";
        ctx.fillRect(obj.x, obj.y, obj.w, obj.h);
        ctx.strokeStyle = "rgba(199,125,255,0.2)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(obj.x, obj.y, obj.w, obj.h);
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(199,125,255,0.5)";
        ctx.font = "11px 'Nunito', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("MIRROR", obj.x + obj.w / 2, obj.y + 16);
        ctx.restore();
        break;
      }
    }
  },

  _drawPlayer(player, myId, tick) {
    const { ctx } = this;
    if (!player || player.dead) return;

    const t = tick / 60;
    const isMe = player.id === myId;
    const color = PLAYER_COLORS[player.color] || "#ffffff";
    const R = 16;

    // bob animation
    const bob = player.moving ? Math.sin(t * 8 + player.id.charCodeAt(0)) * 2 : 0;
    const px = player.x;
    const py = player.y + bob;

    ctx.save();

    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(px, py + R + 2, R * 0.8, R * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // glow for "me"
    if (isMe) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
    }

    // carrying indicator
    if (player.isCarrying) {
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.beginPath();
      ctx.arc(px, py, R + 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // body circle
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px, py, R, 0, Math.PI * 2);
    ctx.fill();

    // shine
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.arc(px - 4, py - 4, R * 0.45, 0, Math.PI * 2);
    ctx.fill();

    // eyes
    ctx.shadowBlur = 0;
    const eyeOffX = player.facing === "left" ? -4 : player.facing === "right" ? 4 : 0;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(px + eyeOffX - 4, py - 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px + eyeOffX + 4, py - 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(px + eyeOffX - 3.5, py - 2, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px + eyeOffX + 4.5, py - 2, 2, 0, Math.PI * 2);
    ctx.fill();

    // celebrate animation
    if (player.celebrating) {
      ctx.font = "18px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🎉", px + Math.sin(t * 6) * 10, py - R - 10);
    }

    // "ME" indicator ring
    if (isMe) {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(px, py, R + 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // mirrored indicator
    if (player.mirrored) {
      ctx.fillStyle = "#c77dff";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("↔", px, py - R - 14);
    }

    // name tag
    ctx.shadowBlur = 0;
    const nameY = py - R - 22;
    const name = isMe ? (player.name + " ★") : player.name;
    ctx.font = `bold 11px 'Nunito', sans-serif`;
    ctx.textAlign = "center";
    const nameW = ctx.measureText(name).width + 8;
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.beginPath();
    ctx.roundRect(px - nameW / 2, nameY - 7, nameW, 14, 4);
    ctx.fill();
    ctx.fillStyle = isMe ? "#ffd93d" : "#e8eaf6";
    ctx.textBaseline = "middle";
    ctx.fillText(name, px, nameY);

    ctx.restore();
  },

  drawHUD(ctx, gameState, level, myId, tick) {
    // done in game.js overlay
  },

  drawCountdown(ctx, W, H, num) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = num > 0 ? "#ffd93d" : "#6bcb77";
    ctx.font = `bold ${num > 0 ? 140 : 80}px 'Fredoka One', cursive`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(num > 0 ? num : "GO!", W / 2, H / 2);
    ctx.restore();
  },

  drawWin(ctx, W, H, stars, tick) {
    const t = tick / 60;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#6bcb77";
    ctx.font = `bold 60px 'Fredoka One', cursive`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("LEVEL CLEAR!", W / 2, H / 2 - 60);

    ctx.font = "50px sans-serif";
    const starStr = "⭐".repeat(stars) + "☆".repeat(3 - stars);
    ctx.fillText(starStr, W / 2, H / 2 + 10);

    ctx.fillStyle = "#e8eaf6";
    ctx.font = `18px 'Nunito', sans-serif`;
    ctx.fillText("Next level in 3 seconds…", W / 2, H / 2 + 70);
    ctx.restore();
  },

  drawFail(ctx, W, H) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.8)";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#ff6b6b";
    ctx.font = `bold 60px 'Fredoka One', cursive`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("TRY AGAIN!", W / 2, H / 2 - 20);

    ctx.fillStyle = "#e8eaf6";
    ctx.font = `18px 'Nunito', sans-serif`;
    ctx.fillText("Restarting…", W / 2, H / 2 + 40);
    ctx.restore();
  },
};

if (typeof module !== "undefined") module.exports = { Renderer, PLAYER_COLORS, PLAYER_COLOR_KEYS };
