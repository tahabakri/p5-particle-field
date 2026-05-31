import './style.css'
import p5 from 'p5'

/* -------------------------------------------------------------------------
   Every feel-knob for the simulation lives here. Tweak the scene without
   hunting through the loop below.
------------------------------------------------------------------------- */
const cfg = {
  spacing: 40,          // grid gap when the field is seeded
  sizeMin: 9,
  sizeMax: 17,
  maxParticles: 650,    // hard cap so the sim stays at 60fps
  gravity: 0,           // 0 = suspended fluid field; >0 = particles settle/pile
  damping: 0.95,        // velocity retained each frame (lower = calmer)
  bounce: 0.55,         // energy kept when hitting an edge
  interactRadius: 40,   // neighbour range for repulsion + flow
  repulsion: 0.9,       // how hard packed particles shove apart
  correction: 0.22,     // hard overlap separation strength
  blend: 0.10,          // velocity blending → smooth, flock-like flow
  mouseRadius: 175,     // cursor influence range
  mousePush: 1.1,       // outward shove near the cursor
  mouseDrag: 0.10,      // how much cursor *motion* sweeps particles along
  rippleRadius: 260,    // click shockwave range
  rippleForce: 9        // click shockwave strength
}

const palette = ["#f2eee4", "#f2eee4", "#f2eee4", "#ffffff", "#d6ff4f"]

// p5 instance mode: everything lives inside the sketch closure so it can use
// the `p` instance (instead of the globals p5 only exposes in its CDN build).
const sketch = (p) => {
  let particles = []

  class Particle {
    constructor(x, y) {
      this.x = x; this.y = y
      this.lastX = x; this.lastY = y
      this.vx = 0; this.vy = 0
      this.ax = 0; this.ay = 0
      this.size = cfg.sizeMin + Math.random() * (cfg.sizeMax - cfg.sizeMin)
      this.shape = Math.floor(Math.random() * 3)   // 0 tri · 1 square · 2 circle
      this.rotation = Math.random() * Math.PI * 2
      this.rotVel = (Math.random() - 0.5) * 0.02
      this.density = 0                              // rises when packed; feeds gravity/damping
      this.col = palette[Math.floor(Math.random() * palette.length)]
    }

    // pairwise interaction: repel, separate overlaps, blend velocities
    interact(o) {
      const dx = this.x - o.x, dy = this.y - o.y
      const d = Math.hypot(dx, dy)
      if (d >= cfg.interactRadius || d === 0) return

      const nx = dx / d, ny = dy / d
      const closeness = 1 - d / cfg.interactRadius  // 0..1

      // denser when neighbours crowd in
      this.density += closeness
      o.density += closeness

      // spring them apart
      const f = closeness * cfg.repulsion
      this.ax += nx * f; this.ay += ny * f
      o.ax -= nx * f;    o.ay -= ny * f

      // resolve hard overlap (eased near the floor for a grounded feel)
      const minDist = (this.size + o.size) / 2
      if (d < minDist) {
        const ground = this.y > p.height - 60 ? 0.4 : 1
        const push = (minDist - d) * cfg.correction * ground
        this.x += nx * push; this.y += ny * push
        o.x -= nx * push;    o.y -= ny * push
      }

      // blend velocities so the field flows instead of jittering
      const b = closeness * cfg.blend
      const avx = (this.vx + o.vx) / 2, avy = (this.vy + o.vy) / 2
      this.vx += (avx - this.vx) * b; this.vy += (avy - this.vy) * b
      o.vx += (avx - o.vx) * b;       o.vy += (avy - o.vy) * b
    }

    update(dt) {
      this.lastX = this.x; this.lastY = this.y
      this.rotation += this.rotVel * dt

      // gravity, scaled by how packed the particle is
      this.ay += cfg.gravity * (1 + this.density * 0.5)

      // cursor interaction on hover: push outward + sweep along cursor motion
      const dx = this.x - p.mouseX, dy = this.y - p.mouseY
      const dist = Math.hypot(dx, dy)
      if (dist < cfg.mouseRadius && dist > 0.01) {
        const t = 1 - dist / cfg.mouseRadius       // 0..1, stronger when close
        const nx = dx / dist, ny = dy / dist
        const mvx = p.mouseX - p.pmouseX, mvy = p.mouseY - p.pmouseY
        this.ax += nx * t * cfg.mousePush + mvx * t * cfg.mouseDrag
        this.ay += ny * t * cfg.mousePush + mvy * t * cfg.mouseDrag
        this.rotVel += (Math.hypot(mvx, mvy) * 0.0006 + t * 0.008) * (Math.random() < 0.5 ? 1 : -1)
      }

      // integrate with damping (heavier/denser = a touch more sluggish)
      const damp = cfg.damping - this.density * 0.02
      this.vx = (this.vx + this.ax * dt) * damp
      this.vy = (this.vy + this.ay * dt) * damp
      this.x += this.vx * dt
      this.y += this.vy * dt

      // bounce off the viewport edges, losing energy each hit
      const r = this.size / 2
      if (this.x < r) { this.x = r; this.vx *= -cfg.bounce }
      else if (this.x > p.width - r) { this.x = p.width - r; this.vx *= -cfg.bounce }
      if (this.y < r) { this.y = r; this.vy *= -cfg.bounce }
      else if (this.y > p.height - r) { this.y = p.height - r; this.vy *= -cfg.bounce; this.vx *= 0.92 }

      // reset accumulators for next frame
      this.ax = 0; this.ay = 0; this.density = 0

      // keep rotation from spinning out forever
      this.rotVel *= 0.99
    }

    render() {
      // interpolate render position for extra smoothness
      const ix = (this.lastX + this.x) / 2
      const iy = (this.lastY + this.y) / 2
      p.push()
      p.translate(ix, iy)
      p.rotate(this.rotation)
      p.noStroke()
      p.fill(this.col)
      const s = this.size
      if (this.shape === 0) {
        const h = s * 0.95
        p.triangle(0, -h / 2, -s / 2, h / 2, s / 2, h / 2)
      } else if (this.shape === 1) {
        p.square(0, 0, s)            // rectMode(CENTER) set in setup
      } else {
        p.circle(0, 0, s)
      }
      p.pop()
    }
  }

  function seedField() {
    particles = []
    const sp = cfg.spacing
    const cols = Math.max(1, Math.floor((p.width * 0.92) / sp))
    const rows = Math.max(1, Math.floor((p.height * 0.92) / sp))
    const startX = (p.width - (cols - 1) * sp) / 2
    const startY = (p.height - (rows - 1) * sp) / 2
    let count = 0
    for (let row = 0; row < rows && count < cfg.maxParticles; row++) {
      for (let col = 0; col < cols && count < cfg.maxParticles; col++) {
        const jx = (Math.random() - 0.5) * sp * 0.6   // jitter breaks the grid
        const jy = (Math.random() - 0.5) * sp * 0.6
        particles.push(new Particle(startX + col * sp + jx, startY + row * sp + jy))
        count++
      }
    }
  }

  p.setup = () => {
    const c = p.createCanvas(p.windowWidth, p.windowHeight)
    c.parent("canvas-holder")
    p.frameRate(60)
    p.rectMode(p.CENTER)
    seedField()
  }

  p.draw = () => {
    p.background("#1e2bd6")
    const dt = Math.min(p.deltaTime / 16.667, 2)   // normalise to ~60fps

    // --- spatial grid: only check particles in the same / neighbouring cells ---
    const cell = cfg.interactRadius
    const grid = new Map()
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i]
      const key = ((pt.x / cell) | 0) + "," + ((pt.y / cell) | 0)
      let bucket = grid.get(key)
      if (!bucket) { bucket = []; grid.set(key, bucket) }
      bucket.push(i)
    }
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i]
      const cx = (pt.x / cell) | 0, cy = (pt.y / cell) | 0
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const bucket = grid.get((cx + ox) + "," + (cy + oy))
          if (!bucket) continue
          for (let k = 0; k < bucket.length; k++) {
            const j = bucket[k]
            if (j > i) pt.interact(particles[j])   // each pair once
          }
        }
      }
    }

    // pulled apart from rendering so positions are final before we draw
    for (let i = 0; i < particles.length; i++) particles[i].update(dt)
    for (let i = 0; i < particles.length; i++) particles[i].render()
  }

  // click sends a shockwave through the field
  p.mousePressed = () => {
    for (const pt of particles) {
      const dx = pt.x - p.mouseX, dy = pt.y - p.mouseY
      const d = Math.hypot(dx, dy)
      if (d < cfg.rippleRadius && d > 0.01) {
        const t = 1 - d / cfg.rippleRadius
        pt.vx += (dx / d) * t * cfg.rippleForce
        pt.vy += (dy / d) * t * cfg.rippleForce
        pt.rotVel += (Math.random() - 0.5) * 0.15 * t
      }
    }
  }

  p.windowResized = () => {
    p.resizeCanvas(p.windowWidth, p.windowHeight)
    seedField()
  }

  /* --- controls --- */
  document.getElementById("reset-btn").addEventListener("click", () => seedField())
  const gBtn = document.getElementById("gravity-btn")
  gBtn.addEventListener("click", () => {
    cfg.gravity = cfg.gravity === 0 ? 0.12 : 0
    const on = cfg.gravity !== 0
    gBtn.textContent = "Gravity: " + (on ? "on" : "off")
    gBtn.classList.toggle("on", on)
  })
}

new p5(sketch)
