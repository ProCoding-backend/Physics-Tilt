const canvas = document.getElementById("world")
const ctx = canvas.getContext("2d")

canvas.width = innerWidth
canvas.height = innerHeight

const isMobile = /Mobi|Android/i.test(navigator.userAgent)

const gravity = 0.15
const friction = 0.996
const restitution = 0.4

let tiltX = 0
let tiltY = 1
let tiltTextX = 0
let tiltTextY = 0

window.addEventListener("resize", () => {
  canvas.width = innerWidth
  canvas.height = innerHeight
})

window.addEventListener("deviceorientation", e => {
  tiltX = (e.gamma || 0) / 40
  tiltY = (e.beta || 0) / 40
  tiltTextX = Math.round(e.gamma || 0)
  tiltTextY = Math.round(e.beta || 0)
})

window.addEventListener("mousemove", e => {
  tiltX = (e.clientX / innerWidth - 0.5) * 2
  tiltY = (e.clientY / innerHeight - 0.5) * 2
  tiltTextX = Math.round(tiltX * 30)
  tiltTextY = Math.round(tiltY * 30)
})

const colors = [
  "#ff0f6b","#00f0ff","#ffe600","#7cff00",
  "#a66cff","#ff8c00","#00ff9c","#ff006a",
  "#00b7ff","#ff4d4d"
]

class Body {
  constructor(x, y, r, type) {
    this.x = x
    this.y = y
    this.r = r
    this.mass = r * 0.15
    this.vx = (Math.random() - 0.5) * 3
    this.vy = (Math.random() - 0.5) * 3
    this.rotation = Math.random() * Math.PI
    this.rv = (Math.random() - 0.5) * 0.05
    this.type = type
    this.color = colors[Math.floor(Math.random() * colors.length)]
    this.drag = false
  }

  draw() {
    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.rotate(this.rotation)

    ctx.beginPath()
    if (this.type === "circle") ctx.arc(0, 0, this.r, 0, Math.PI * 2)
    if (this.type === "square") ctx.rect(-this.r, -this.r, this.r * 2, this.r * 2)
    if (this.type === "triangle") {
      ctx.moveTo(0, -this.r)
      ctx.lineTo(-this.r, this.r)
      ctx.lineTo(this.r, this.r)
      ctx.closePath()
    }

    ctx.fillStyle = this.color
    ctx.shadowColor = this.color
    ctx.shadowBlur = 18
    ctx.fill()
    ctx.restore()
    ctx.shadowBlur = 0
  }

  update() {
    if (!this.drag) {
      this.vx += tiltX * gravity * this.mass
      this.vy += tiltY * gravity * this.mass
      this.vx *= friction
      this.vy *= friction
      this.rotation += this.rv
    }

    this.x += this.vx
    this.y += this.vy

    if (this.x < this.r) { this.x = this.r; this.vx *= -restitution }
    if (this.x > canvas.width - this.r) { this.x = canvas.width - this.r; this.vx *= -restitution }
    if (this.y < this.r) { this.y = this.r; this.vy *= -restitution }
    if (this.y > canvas.height - this.r) { this.y = canvas.height - this.r; this.vy *= -restitution }
  }
}

const bodies = []

const create = (n, type, min, max) => {
  for (let i = 0; i < n; i++) {
    bodies.push(
      new Body(
        Math.random() * canvas.width,
        Math.random() * canvas.height * 0.4,
        min + Math.random() * max,
        type
      )
    )
  }
}

create(7, "circle", 14, 16)
create(7, "square", 16, 18)
create(7, "triangle", 18, 20)

function collide(a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const dist = Math.hypot(dx, dy)
  const min = a.r + b.r

  if (dist < min) {
    const nx = dx / dist
    const ny = dy / dist
    const overlap = min - dist

    a.x -= nx * overlap * (b.mass / (a.mass + b.mass))
    a.y -= ny * overlap * (b.mass / (a.mass + b.mass))
    b.x += nx * overlap * (a.mass / (a.mass + b.mass))
    b.y += ny * overlap * (a.mass / (a.mass + b.mass))

    const tx = -ny
    const ty = nx

    const dpTan1 = a.vx * tx + a.vy * ty
    const dpTan2 = b.vx * tx + b.vy * ty

    const dpNorm1 = a.vx * nx + a.vy * ny
    const dpNorm2 = b.vx * nx + b.vy * ny

    const m1 = (dpNorm1 * (a.mass - b.mass) + 2 * b.mass * dpNorm2) / (a.mass + b.mass)
    const m2 = (dpNorm2 * (b.mass - a.mass) + 2 * a.mass * dpNorm1) / (a.mass + b.mass)

    a.vx = tx * dpTan1 + nx * m1
    a.vy = ty * dpTan1 + ny * m1
    b.vx = tx * dpTan2 + nx * m2
    b.vy = ty * dpTan2 + ny * m2
  }
}

let active = null

const getPos = e => e.touches ? e.touches[0] : e

canvas.addEventListener("pointerdown", e => {
  const p = getPos(e)
  bodies.forEach(b => {
    if (Math.hypot(p.clientX - b.x, p.clientY - b.y) < b.r) {
      active = b
      b.drag = true
    }
  })
})

canvas.addEventListener("pointermove", e => {
  if (!active) return
  const p = getPos(e)
  active.x = p.clientX
  active.y = p.clientY
  active.vx = 0
  active.vy = 0
})

canvas.addEventListener("pointerup", () => {
  if (active) active.drag = false
  active = null
})

gsap.ticker.add(() => {
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  for (let i = 0; i < bodies.length; i++) {
    bodies[i].update()
    for (let j = i + 1; j < bodies.length; j++) collide(bodies[i], bodies[j])
    bodies[i].draw()
  }

  ctx.fillStyle = "#ffffffaa"
  ctx.font = isMobile ? "20px Quantico" : "24px Quantico"
  ctx.textAlign = "center"
  ctx.fillText(`Tilt X: ${tiltTextX}°`, canvas.width / 2, canvas.height / 2 - 10)
  ctx.fillText(`Tilt Y: ${tiltTextY}°`, canvas.width / 2, canvas.height / 2 + 18)
})
