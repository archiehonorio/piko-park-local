// ═══════════════════════════════════════════════════════════
//  PIKO PARK — network.js
//  PeerJS host/peer architecture, message routing
// ═══════════════════════════════════════════════════════════

const Network = {
  myId: null,
  isHost: false,
  hostPeer: null,
  joinerPeer: null,
  peers: {},       // id → { conn, name }
  roomPin: null,
  onMessage: null, // callback(msg, fromId)
  onPlayerJoin: null,
  onPlayerLeave: null,
  onOpen: null,
  onError: null,
  onHostReady: null,

  // ── HOST: create room ──────────────────────────────────
  createRoom(onReady, onError) {
    this.isHost = true;
    this.myId = "host";
    this.roomPin = String(Math.floor(100000 + Math.random() * 900000));
    const peerId = "pikopark-" + this.roomPin;

    if (this.hostPeer) { try { this.hostPeer.destroy(); } catch {} }
    this.hostPeer = new Peer(peerId);

    this.hostPeer.on("open", () => {
      if (onReady) onReady(this.roomPin);
    });

    this.hostPeer.on("connection", (conn) => {
      const shortId = "p_" + conn.peer.replace(/[^a-z0-9]/gi, "").slice(-8);
      this.peers[shortId] = { name: "", conn };

      conn.on("open", () => {
        conn.send(JSON.stringify({ type: "assign-id", yourId: shortId }));
      });

      conn.on("data", (raw) => {
        try {
          const msg = JSON.parse(raw);
          if (this.onMessage) this.onMessage(msg, shortId);
        } catch {}
      });

      conn.on("close", () => {
        const name = this.peers[shortId]?.name || shortId;
        delete this.peers[shortId];
        if (this.onPlayerLeave) this.onPlayerLeave(shortId, name);
      });

      conn.on("error", (err) => console.warn("Peer conn error:", err));
    });

    this.hostPeer.on("error", (err) => {
      if (err.type === "unavailable-id") {
        // retry with new pin
        this.roomPin = String(Math.floor(100000 + Math.random() * 900000));
        this.createRoom(onReady, onError);
      } else {
        if (onError) onError(err.message);
      }
    });
  },

  // ── GUEST: join room ───────────────────────────────────
  joinRoom(pin, onConnected, onFailed) {
    this.isHost = false;
    this.roomPin = pin;

    if (this.joinerPeer) { try { this.joinerPeer.destroy(); } catch {} }
    this.joinerPeer = new Peer();

    this.joinerPeer.on("open", () => {
      const hostPeerId = "pikopark-" + pin;
      const conn = this.joinerPeer.connect(hostPeerId, { reliable: true });
      this.peers["host"] = { name: "Host", conn };

      conn.on("open", () => {});

      conn.on("data", (raw) => {
        try {
          const msg = JSON.parse(raw);
          if (this.onMessage) this.onMessage(msg, "host");
        } catch {}
      });

      conn.on("close", () => {
        if (this.onPlayerLeave) this.onPlayerLeave("host", "Host");
      });

      conn.on("error", (err) => {
        if (onFailed) onFailed("Connection error: " + err.message);
      });

      // timeout
      setTimeout(() => {
        if (!this.myId) {
          if (onFailed) onFailed("Host not found. Check the PIN.");
        }
      }, 10000);
    });

    this.joinerPeer.on("error", (err) => {
      const msg = err.type === "peer-unavailable"
        ? "Room not found. Check the PIN."
        : "Error: " + err.message;
      if (onFailed) onFailed(msg);
    });

    // store callbacks to call once assign-id arrives
    this._onConnected = onConnected;
  },

  // Called when host sends assign-id
  assignId(id, name) {
    this.myId = id;
    this.sendToHost({ type: "join", name });
    if (this._onConnected) this._onConnected(id);
  },

  // ── SEND ───────────────────────────────────────────────
  sendTo(id, msg) {
    const p = this.peers[id];
    if (p && p.conn && p.conn.open) {
      p.conn.send(JSON.stringify(msg));
    }
  },

  sendToHost(msg) {
    this.sendTo("host", msg);
  },

  broadcast(msg, excludeId = null) {
    const str = JSON.stringify(msg);
    for (const [id, p] of Object.entries(this.peers)) {
      if (id !== excludeId && p.conn && p.conn.open) {
        p.conn.send(str);
      }
    }
  },

  broadcastAndSelf(msg) {
    this.broadcast(msg);
    if (this.onMessage) this.onMessage(msg, this.myId);
  },

  // ── HELPERS ────────────────────────────────────────────
  connectedPeerIds() {
    return Object.entries(this.peers)
      .filter(([, p]) => p.conn && p.conn.open && p.name)
      .map(([id]) => id);
  },

  connectedCount() {
    return this.connectedPeerIds().length;
  },

  nameOf(id) {
    if (id === this.myId) return window.GAME?.myName || "Me";
    return this.peers[id]?.name || id;
  },

  destroy() {
    try { if (this.hostPeer) this.hostPeer.destroy(); } catch {}
    try { if (this.joinerPeer) this.joinerPeer.destroy(); } catch {}
    this.peers = {};
    this.myId = null;
  },
};

if (typeof module !== "undefined") module.exports = { Network };
