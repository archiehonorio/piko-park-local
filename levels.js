// ═══════════════════════════════════════════════════════════
//  PIKO PARK — levels.js
//  All 10 puzzle level definitions
// ═══════════════════════════════════════════════════════════

const TILE = 40; // base tile size

const LEVELS = [

  // ─────────────────────────────────────────────────────────
  // LEVEL 1 — All Aboard
  // Everyone step on a pressure plate
  // ─────────────────────────────────────────────────────────
  {
    id: 1,
    name: "All Aboard",
    description: "Everyone stand on a pressure plate at the same time!",
    timeLimit: 40,
    bgColor: "#1a2a1a",
    floorColor: "#2d4a2d",
    accentColor: "#6bcb77",
    map: { width: 800, height: 500 },
    walls: [
      // border walls
      { x: 0,   y: 0,   w: 800, h: 20  },
      { x: 0,   y: 480, w: 800, h: 20  },
      { x: 0,   y: 0,   w: 20,  h: 500 },
      { x: 780, y: 0,   w: 20,  h: 500 },
      // inner dividers
      { x: 200, y: 100, w: 20,  h: 140 },
      { x: 200, y: 260, w: 20,  h: 140 },
      { x: 580, y: 100, w: 20,  h: 140 },
      { x: 580, y: 260, w: 20,  h: 140 },
    ],
    spawnPoints: [
      { x: 80,  y: 200 }, { x: 80,  y: 280 },
      { x: 120, y: 200 }, { x: 120, y: 280 },
      { x: 140, y: 240 }, { x: 80,  y: 240 },
      { x: 100, y: 180 }, { x: 100, y: 300 },
    ],
    objects: [
      { type: "pressure-plate", id: "pp1", x: 300, y: 180, label: "1" },
      { type: "pressure-plate", id: "pp2", x: 400, y: 180, label: "2" },
      { type: "pressure-plate", id: "pp3", x: 500, y: 180, label: "3" },
      { type: "pressure-plate", id: "pp4", x: 300, y: 300, label: "4" },
      { type: "pressure-plate", id: "pp5", x: 400, y: 300, label: "5" },
      { type: "pressure-plate", id: "pp6", x: 500, y: 300, label: "6" },
      { type: "pressure-plate", id: "pp7", x: 350, y: 240, label: "7" },
      { type: "pressure-plate", id: "pp8", x: 450, y: 240, label: "8" },
      { type: "goal-zone", id: "goal", x: 620, y: 200, w: 140, h: 100, label: "EXIT" },
      { type: "gate",   id: "gate1", x: 600, y: 180, w: 20, h: 140, openWhen: ["pp1","pp2","pp3","pp4","pp5","pp6","pp7","pp8"], openCount: true },
    ],
    winCondition: { type: "all-plates-active", targets: ["pp1","pp2","pp3","pp4","pp5","pp6","pp7","pp8"] },
    hint: "Each player needs to stand on ONE plate — spread out!",
  },

  // ─────────────────────────────────────────────────────────
  // LEVEL 2 — Box It Up
  // Push a box to the goal
  // ─────────────────────────────────────────────────────────
  {
    id: 2,
    name: "Box It Up",
    description: "Push the box together to reach the goal!",
    timeLimit: 50,
    bgColor: "#1a1a2a",
    floorColor: "#2d2d4a",
    accentColor: "#4d96ff",
    map: { width: 800, height: 500 },
    walls: [
      { x: 0,   y: 0,   w: 800, h: 20  },
      { x: 0,   y: 480, w: 800, h: 20  },
      { x: 0,   y: 0,   w: 20,  h: 500 },
      { x: 780, y: 0,   w: 20,  h: 500 },
      // obstacles
      { x: 200, y: 20,  w: 20,  h: 200 },
      { x: 200, y: 300, w: 20,  h: 180 },
      { x: 400, y: 150, w: 20,  h: 180 },
      { x: 550, y: 20,  w: 20,  h: 150 },
      { x: 550, y: 260, w: 20,  h: 220 },
    ],
    spawnPoints: [
      { x: 60,  y: 150 }, { x: 100, y: 150 },
      { x: 60,  y: 250 }, { x: 100, y: 250 },
      { x: 60,  y: 200 }, { x: 100, y: 200 },
      { x: 60,  y: 320 }, { x: 100, y: 320 },
    ],
    objects: [
      { type: "box", id: "box1", x: 290, y: 220, w: 40, h: 40, color: "#ffd93d", pushable: true },
      { type: "goal-zone", id: "goal", x: 620, y: 200, w: 120, h: 100, label: "GOAL" },
    ],
    winCondition: { type: "box-at-goal", boxId: "box1", goalId: "goal" },
    hint: "Surround the box and push together — it's heavy!",
  },

  // ─────────────────────────────────────────────────────────
  // LEVEL 3 — Don't Touch Red
  // Navigate a maze, red tiles = instant fail
  // ─────────────────────────────────────────────────────────
  {
    id: 3,
    name: "Don't Touch Red",
    description: "Get EVERYONE to the exit — but avoid the red tiles!",
    timeLimit: 45,
    bgColor: "#2a1a1a",
    floorColor: "#4a2d2d",
    accentColor: "#ff6b6b",
    map: { width: 800, height: 500 },
    walls: [
      { x: 0,   y: 0,   w: 800, h: 20  },
      { x: 0,   y: 480, w: 800, h: 20  },
      { x: 0,   y: 0,   w: 20,  h: 500 },
      { x: 780, y: 0,   w: 20,  h: 500 },
      // maze walls
      { x: 140, y: 20,  w: 20,  h: 180 },
      { x: 140, y: 300, w: 20,  h: 180 },
      { x: 260, y: 120, w: 20,  h: 260 },
      { x: 380, y: 20,  w: 20,  h: 200 },
      { x: 380, y: 320, w: 20,  h: 160 },
      { x: 500, y: 100, w: 20,  h: 300 },
      { x: 620, y: 20,  w: 20,  h: 180 },
      { x: 620, y: 300, w: 20,  h: 180 },
    ],
    spawnPoints: [
      { x: 60,  y: 150 }, { x: 60,  y: 200 },
      { x: 60,  y: 250 }, { x: 60,  y: 300 },
      { x: 80,  y: 150 }, { x: 80,  y: 200 },
      { x: 80,  y: 250 }, { x: 80,  y: 300 },
    ],
    objects: [
      // danger zones
      { type: "danger-zone", id: "d1", x: 160, y: 200, w: 80,  h: 80  },
      { type: "danger-zone", id: "d2", x: 280, y: 100, w: 80,  h: 80  },
      { type: "danger-zone", id: "d3", x: 280, y: 340, w: 80,  h: 80  },
      { type: "danger-zone", id: "d4", x: 400, y: 220, w: 80,  h: 80  },
      { type: "danger-zone", id: "d5", x: 520, y: 150, w: 80,  h: 80  },
      { type: "danger-zone", id: "d6", x: 520, y: 310, w: 80,  h: 80  },
      { type: "goal-zone",   id: "goal", x: 650, y: 200, w: 110, h: 100, label: "EXIT" },
    ],
    winCondition: { type: "all-at-goal", goalId: "goal" },
    hint: "If anyone touches red — everyone restarts! Stay safe!",
  },

  // ─────────────────────────────────────────────────────────
  // LEVEL 4 — Chain Reaction
  // Hit switches in the correct order
  // ─────────────────────────────────────────────────────────
  {
    id: 4,
    name: "Chain Reaction",
    description: "Hit the switches in order: 1 → 2 → 3 → 4!",
    timeLimit: 55,
    bgColor: "#1a1a1a",
    floorColor: "#252525",
    accentColor: "#c77dff",
    map: { width: 800, height: 500 },
    walls: [
      { x: 0,   y: 0,   w: 800, h: 20  },
      { x: 0,   y: 480, w: 800, h: 20  },
      { x: 0,   y: 0,   w: 20,  h: 500 },
      { x: 780, y: 0,   w: 20,  h: 500 },
      { x: 200, y: 20,  w: 20,  h: 460 },
      { x: 400, y: 20,  w: 20,  h: 460 },
      { x: 600, y: 20,  w: 20,  h: 460 },
    ],
    spawnPoints: [
      { x: 60,  y: 200 }, { x: 100, y: 200 },
      { x: 60,  y: 280 }, { x: 100, y: 280 },
      { x: 60,  y: 160 }, { x: 100, y: 160 },
      { x: 60,  y: 320 }, { x: 100, y: 320 },
    ],
    objects: [
      { type: "sequence-switch", id: "sw1", x: 280, y: 240, order: 1, label: "1", activates: "gate1" },
      { type: "gate", id: "gate1", x: 380, y: 100, w: 20, h: 180, openWhen: ["sw1"], horizontal: false },
      { type: "gate", id: "gate1b", x: 380, y: 340, w: 20, h: 140, openWhen: ["sw1"], horizontal: false },

      { type: "sequence-switch", id: "sw2", x: 480, y: 240, order: 2, label: "2", activates: "gate2" },
      { type: "gate", id: "gate2", x: 580, y: 100, w: 20, h: 180, openWhen: ["sw1","sw2"], horizontal: false },
      { type: "gate", id: "gate2b", x: 580, y: 340, w: 20, h: 140, openWhen: ["sw1","sw2"], horizontal: false },

      { type: "sequence-switch", id: "sw3", x: 680, y: 180, order: 3, label: "3" },
      { type: "sequence-switch", id: "sw4", x: 680, y: 300, order: 4, label: "4" },
      { type: "goal-zone", id: "goal", x: 650, y: 390, w: 120, h: 80, label: "EXIT" },
    ],
    winCondition: { type: "sequence-complete", sequence: ["sw1","sw2","sw3","sw4"] },
    hint: "One player per switch — hit them in order 1, 2, 3, 4!",
  },

  // ─────────────────────────────────────────────────────────
  // LEVEL 5 — Color Sort
  // Each player goes to their matching color zone
  // ─────────────────────────────────────────────────────────
  {
    id: 5,
    name: "Color Sort",
    description: "Find your color zone and stand in it!",
    timeLimit: 40,
    bgColor: "#0f1117",
    floorColor: "#1a1d27",
    accentColor: "#ffd93d",
    map: { width: 800, height: 500 },
    walls: [
      { x: 0,   y: 0,   w: 800, h: 20  },
      { x: 0,   y: 480, w: 800, h: 20  },
      { x: 0,   y: 0,   w: 20,  h: 500 },
      { x: 780, y: 0,   w: 20,  h: 500 },
      // dividers creating zones
      { x: 380, y: 20,  w: 20,  h: 200 },
      { x: 380, y: 300, w: 20,  h: 180 },
      { x: 200, y: 240, w: 380, h: 20  },
    ],
    spawnPoints: [
      { x: 100, y: 240 }, { x: 140, y: 240 },
      { x: 100, y: 200 }, { x: 140, y: 200 },
      { x: 100, y: 280 }, { x: 140, y: 280 },
      { x: 100, y: 160 }, { x: 140, y: 160 },
    ],
    objects: [
      { type: "color-zone", id: "zone-red",    x: 430, y: 30,  w: 160, h: 100, color: "#ff6b6b", playerColor: "red"    },
      { type: "color-zone", id: "zone-blue",   x: 610, y: 30,  w: 150, h: 100, color: "#4d96ff", playerColor: "blue"   },
      { type: "color-zone", id: "zone-green",  x: 430, y: 150, w: 160, h: 100, color: "#6bcb77", playerColor: "green"  },
      { type: "color-zone", id: "zone-yellow", x: 610, y: 150, w: 150, h: 100, color: "#ffd93d", playerColor: "yellow" },
      { type: "color-zone", id: "zone-purple", x: 430, y: 270, w: 160, h: 100, color: "#c77dff", playerColor: "purple" },
      { type: "color-zone", id: "zone-orange", x: 610, y: 270, w: 150, h: 100, color: "#f77f00", playerColor: "orange" },
      { type: "color-zone", id: "zone-pink",   x: 430, y: 380, w: 160, h: 90,  color: "#ff85a1", playerColor: "pink"   },
      { type: "color-zone", id: "zone-cyan",   x: 610, y: 380, w: 150, h: 90,  color: "#06d6a0", playerColor: "cyan"   },
    ],
    winCondition: { type: "color-sort-complete" },
    hint: "Check your color on the scoreboard, then find your zone!",
  },

  // ─────────────────────────────────────────────────────────
  // LEVEL 6 — Carry Together
  // Two players must both grab the same heavy box
  // ─────────────────────────────────────────────────────────
  {
    id: 6,
    name: "Carry Together",
    description: "The box is too heavy! 2 players must carry it together!",
    timeLimit: 60,
    bgColor: "#1a1500",
    floorColor: "#2a2200",
    accentColor: "#f77f00",
    map: { width: 800, height: 500 },
    walls: [
      { x: 0,   y: 0,   w: 800, h: 20  },
      { x: 0,   y: 480, w: 800, h: 20  },
      { x: 0,   y: 0,   w: 20,  h: 500 },
      { x: 780, y: 0,   w: 20,  h: 500 },
      { x: 240, y: 20,  w: 20,  h: 160 },
      { x: 240, y: 320, w: 20,  h: 160 },
      { x: 540, y: 20,  w: 20,  h: 160 },
      { x: 540, y: 320, w: 20,  h: 160 },
      { x: 240, y: 220, w: 300, h: 20  }, // horizontal blocker (has gap)
    ],
    spawnPoints: [
      { x: 80,  y: 200 }, { x: 120, y: 200 },
      { x: 80,  y: 260 }, { x: 120, y: 260 },
      { x: 80,  y: 160 }, { x: 120, y: 160 },
      { x: 80,  y: 320 }, { x: 120, y: 320 },
    ],
    objects: [
      { type: "heavy-box", id: "hbox1", x: 330, y: 215, w: 50, h: 50, color: "#f77f00", requireCarriers: 2 },
      { type: "goal-zone", id: "goal", x: 620, y: 200, w: 130, h: 100, label: "GOAL" },
      { type: "pressure-plate", id: "pp1", x: 270, y: 240, label: "" }, // opens middle gap
    ],
    winCondition: { type: "box-at-goal", boxId: "hbox1", goalId: "goal" },
    hint: "Press E near the box with 2 players at the same time to pick it up!",
  },

  // ─────────────────────────────────────────────────────────
  // LEVEL 7 — Timed Gates
  // Gates open/close on a timer — everyone must pass through
  // ─────────────────────────────────────────────────────────
  {
    id: 7,
    name: "Timed Gates",
    description: "Gates open briefly — get everyone through in time!",
    timeLimit: 50,
    bgColor: "#00101a",
    floorColor: "#001525",
    accentColor: "#06d6a0",
    map: { width: 800, height: 500 },
    walls: [
      { x: 0,   y: 0,   w: 800, h: 20  },
      { x: 0,   y: 480, w: 800, h: 20  },
      { x: 0,   y: 0,   w: 20,  h: 500 },
      { x: 780, y: 0,   w: 20,  h: 500 },
      // gate walls (solid parts)
      { x: 220, y: 20,  w: 20,  h: 140 },
      { x: 220, y: 340, w: 20,  h: 140 },
      { x: 440, y: 20,  w: 20,  h: 100 },
      { x: 440, y: 180, w: 20,  h: 140 },
      { x: 440, y: 400, w: 20,  h: 80  },
      { x: 620, y: 20,  w: 20,  h: 160 },
      { x: 620, y: 320, w: 20,  h: 160 },
    ],
    spawnPoints: [
      { x: 80,  y: 200 }, { x: 80,  y: 260 },
      { x: 110, y: 200 }, { x: 110, y: 260 },
      { x: 80,  y: 160 }, { x: 110, y: 160 },
      { x: 80,  y: 300 }, { x: 110, y: 300 },
    ],
    objects: [
      { type: "timed-gate", id: "tg1", x: 220, y: 160, w: 20, h: 180, openFor: 3, closedFor: 4, offset: 0   },
      { type: "timed-gate", id: "tg2", x: 440, y: 100, w: 20, h: 80,  openFor: 2, closedFor: 5, offset: 2   },
      { type: "timed-gate", id: "tg2b",x: 440, y: 320, w: 20, h: 80,  openFor: 2, closedFor: 5, offset: 2   },
      { type: "timed-gate", id: "tg3", x: 620, y: 180, w: 20, h: 140, openFor: 3, closedFor: 3, offset: 1.5 },
      { type: "goal-zone",  id: "goal",x: 640, y: 200, w: 120, h: 100, label: "EXIT" },
    ],
    winCondition: { type: "all-at-goal", goalId: "goal" },
    hint: "Watch the gate timing — go in groups when it opens!",
  },

  // ─────────────────────────────────────────────────────────
  // LEVEL 8 — Bridge Builder
  // Step on tiles to extend a bridge for others
  // ─────────────────────────────────────────────────────────
  {
    id: 8,
    name: "Bridge Builder",
    description: "Step on tiles to build the bridge — then cross it!",
    timeLimit: 60,
    bgColor: "#0a0a1a",
    floorColor: "#10102a",
    accentColor: "#ff85a1",
    map: { width: 800, height: 500 },
    walls: [
      { x: 0,   y: 0,   w: 800, h: 20  },
      { x: 0,   y: 480, w: 800, h: 20  },
      { x: 0,   y: 0,   w: 20,  h: 500 },
      { x: 780, y: 0,   w: 20,  h: 500 },
      // the pit
      { x: 240, y: 180, w: 320, h: 20  },
      { x: 240, y: 300, w: 320, h: 20  },
      // bridge trigger area separator
      { x: 220, y: 20,  w: 20,  h: 160 },
      { x: 220, y: 320, w: 20,  h: 160 },
      { x: 560, y: 20,  w: 20,  h: 160 },
      { x: 560, y: 320, w: 20,  h: 160 },
    ],
    spawnPoints: [
      { x: 80,  y: 200 }, { x: 80,  y: 260 },
      { x: 110, y: 200 }, { x: 110, y: 260 },
      { x: 80,  y: 160 }, { x: 110, y: 160 },
      { x: 80,  y: 300 }, { x: 110, y: 300 },
    ],
    objects: [
      // bridge tiles in the pit (activated by pressure plates above/below)
      { type: "bridge-tile", id: "bt1", x: 260, y: 200, w: 40, h: 100, activatedBy: "bpp1" },
      { type: "bridge-tile", id: "bt2", x: 300, y: 200, w: 40, h: 100, activatedBy: "bpp2" },
      { type: "bridge-tile", id: "bt3", x: 340, y: 200, w: 40, h: 100, activatedBy: "bpp3" },
      { type: "bridge-tile", id: "bt4", x: 380, y: 200, w: 40, h: 100, activatedBy: "bpp4" },
      { type: "bridge-tile", id: "bt5", x: 420, y: 200, w: 40, h: 100, activatedBy: "bpp5" },
      { type: "bridge-tile", id: "bt6", x: 460, y: 200, w: 40, h: 100, activatedBy: "bpp6" },
      { type: "bridge-tile", id: "bt7", x: 500, y: 200, w: 40, h: 100, activatedBy: "bpp7" },
      { type: "bridge-tile", id: "bt8", x: 540, y: 200, w: 40, h: 100, activatedBy: "bpp8" },
      // pressure plates that activate bridge tiles
      { type: "pressure-plate", id: "bpp1", x: 260, y: 140, label: "" },
      { type: "pressure-plate", id: "bpp2", x: 300, y: 140, label: "" },
      { type: "pressure-plate", id: "bpp3", x: 340, y: 140, label: "" },
      { type: "pressure-plate", id: "bpp4", x: 380, y: 140, label: "" },
      { type: "pressure-plate", id: "bpp5", x: 260, y: 330, label: "" },
      { type: "pressure-plate", id: "bpp6", x: 300, y: 330, label: "" },
      { type: "pressure-plate", id: "bpp7", x: 340, y: 330, label: "" },
      { type: "pressure-plate", id: "bpp8", x: 380, y: 330, label: "" },
      { type: "goal-zone", id: "goal", x: 600, y: 200, w: 150, h: 100, label: "EXIT" },
    ],
    winCondition: { type: "all-at-goal", goalId: "goal" },
    hint: "Some stay on plates to hold the bridge while others cross!",
  },

  // ─────────────────────────────────────────────────────────
  // LEVEL 9 — Mirror Maze
  // Half players have mirrored controls!
  // ─────────────────────────────────────────────────────────
  {
    id: 9,
    name: "Mirror Maze",
    description: "Half of you have MIRRORED controls! Figure it out together!",
    timeLimit: 60,
    bgColor: "#1a0a1a",
    floorColor: "#2a102a",
    accentColor: "#c77dff",
    map: { width: 800, height: 500 },
    walls: [
      { x: 0,   y: 0,   w: 800, h: 20  },
      { x: 0,   y: 480, w: 800, h: 20  },
      { x: 0,   y: 0,   w: 20,  h: 500 },
      { x: 780, y: 0,   w: 20,  h: 500 },
      { x: 180, y: 20,  w: 20,  h: 180 },
      { x: 180, y: 300, w: 20,  h: 180 },
      { x: 340, y: 100, w: 20,  h: 300 },
      { x: 500, y: 20,  w: 20,  h: 200 },
      { x: 500, y: 320, w: 20,  h: 160 },
      { x: 630, y: 100, w: 20,  h: 300 },
    ],
    spawnPoints: [
      { x: 80,  y: 200 }, { x: 80,  y: 260 },
      { x: 110, y: 200 }, { x: 110, y: 260 },
      { x: 80,  y: 160 }, { x: 110, y: 160 },
      { x: 80,  y: 300 }, { x: 110, y: 300 },
    ],
    objects: [
      { type: "mirror-zone", id: "mz1", x: 20, y: 20, w: 160, h: 460 }, // mirrored players start here
      { type: "goal-zone", id: "goal", x: 660, y: 200, w: 110, h: 100, label: "EXIT" },
      { type: "pressure-plate", id: "pp1", x: 220, y: 200, label: "" },
      { type: "pressure-plate", id: "pp2", x: 260, y: 260, label: "" },
      { type: "gate", id: "midgate", x: 320, y: 200, w: 20, h: 100, openWhen: ["pp1","pp2"] },
    ],
    specialRule: "mirror-half",
    winCondition: { type: "all-at-goal", goalId: "goal" },
    hint: "Players 5-8 have mirrored LEFT/RIGHT controls! Coordinate!",
  },

  // ─────────────────────────────────────────────────────────
  // LEVEL 10 — The Final Push
  // All mechanics combined!
  // ─────────────────────────────────────────────────────────
  {
    id: 10,
    name: "The Final Push",
    description: "Everything at once — boxes, plates, gates, timing! GO!",
    timeLimit: 90,
    bgColor: "#0a0a0a",
    floorColor: "#111111",
    accentColor: "#ffd93d",
    map: { width: 800, height: 500 },
    walls: [
      { x: 0,   y: 0,   w: 800, h: 20  },
      { x: 0,   y: 480, w: 800, h: 20  },
      { x: 0,   y: 0,   w: 20,  h: 500 },
      { x: 780, y: 0,   w: 20,  h: 500 },
      // room dividers
      { x: 200, y: 20,  w: 20,  h: 180 },
      { x: 200, y: 300, w: 20,  h: 180 },
      { x: 400, y: 20,  w: 20,  h: 460 },
      { x: 580, y: 100, w: 20,  h: 180 },
      { x: 580, y: 380, w: 20,  h: 100 },
      { x: 580, y: 20,  w: 20,  h: 60  },
    ],
    spawnPoints: [
      { x: 60,  y: 200 }, { x: 100, y: 200 },
      { x: 60,  y: 260 }, { x: 100, y: 260 },
      { x: 60,  y: 160 }, { x: 100, y: 160 },
      { x: 60,  y: 300 }, { x: 100, y: 300 },
    ],
    objects: [
      // Phase 1: pressure plates to open first gate
      { type: "pressure-plate", id: "pp1", x: 100, y: 160, label: "1" },
      { type: "pressure-plate", id: "pp2", x: 100, y: 320, label: "2" },
      { type: "gate", id: "gate1", x: 180, y: 200, w: 20, h: 100, openWhen: ["pp1","pp2"] },
      // Phase 2: push box through middle
      { type: "box", id: "box1", x: 280, y: 225, w: 40, h: 40, color: "#ffd93d", pushable: true },
      { type: "pressure-plate", id: "boxplate", x: 360, y: 240, label: "" },
      // Phase 3: timed gate + sequence switches
      { type: "timed-gate", id: "tg1", x: 380, y: 100, w: 20, h: 180, openFor: 3, closedFor: 4, offset: 0 },
      { type: "timed-gate", id: "tg2", x: 380, y: 290, w: 20, h: 170, openFor: 3, closedFor: 4, offset: 0 },
      { type: "sequence-switch", id: "sw1", x: 490, y: 200, order: 1, label: "A" },
      { type: "sequence-switch", id: "sw2", x: 490, y: 300, order: 2, label: "B" },
      // danger zones
      { type: "danger-zone", id: "d1", x: 420, y: 100, w: 60, h: 80  },
      { type: "danger-zone", id: "d2", x: 420, y: 320, w: 60, h: 80  },
      // Phase 4: goal
      { type: "goal-zone", id: "goal", x: 620, y: 200, w: 140, h: 100, label: "FINISH" },
      { type: "gate", id: "gate2", x: 560, y: 200, w: 20, h: 100, openWhen: ["sw1","sw2"] },
    ],
    winCondition: { type: "all-at-goal", goalId: "goal" },
    hint: "Work in teams — some hold plates, some push, some hit switches!",
  },
];

// export for both browser and node
if (typeof module !== "undefined") module.exports = { LEVELS, TILE };
