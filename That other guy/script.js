const canvas = document.getElementById('canvas')
canvas.width = innerWidth
canvas.height = innerHeight

const ctx = canvas.getContext('2d')

const keys = {}

const frictionFactor = 0.97

addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true
})

addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false
})

addEventListener('resize', () => {
    canvas.width = innerWidth
    canvas.height = innerHeight
})

function clear() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
}

function distance(ball1, ball2) {
    return Math.hypot(ball1.x - ball2.x, ball1.y - ball2.y)
}

class Vector {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }

    add(v) {
        return new Vector(this.x + v.x, this.y + v.y)
    }

    subtract(v) {
        return new Vector(this.x - v.x, this.y - v.y)
    }

    multiplyScalar(k) {
        return new Vector(this.x * k, this.y * k)
    }

    magnitude() {
        return Math.hypot(this.x, this.y)
    }

    unitVector() {
        const mag = this.magnitude()
        return this.multiplyScalar(1/mag)
    }

    normal() {
        return new Vector(-this.y, this.x)
    }

    diff(start, end) {
        return new Vector(end.x - start.x, end.y - start.y)
    }

    draw(startPoint, multi = 1) {
        ctx.beginPath()
        ctx.moveTo(startPoint.x, startPoint.y)
        ctx.lineTo(startPoint.x + this.x * multi, startPoint.y + this.y * multi)
        ctx.lineWidth = 5
        ctx.strokeStyle = 'blue'
        ctx.stroke()
    }
}

class Ball {
    constructor(x, y, rad, controllable = false) {
        this.x = x;
        this.y = y;
        this.rad = rad;
        this.controllable = controllable
    }

    vel = new Vector(0, 0)
    accel = 0.5
    id = crypto.randomUUID()

    draw() {
        ctx.beginPath()
        ctx.arc(this.x, this.y, this.rad, 0, 2 * Math.PI)
        ctx.fillStyle = 'red'
        ctx.fill()
        ctx.strokeStyle = 'black'
        ctx.lineWidth = 3
        ctx.stroke()

        if (this.vel.magnitude() > 0) this.vel.draw(this, this.rad / 3)
    }

    update() {
        this.move()
        this.draw()

        for (const ball of balls) {
            if (ball.id == this.id) continue;

            if (this.isOverlapping(ball)) {
                this.vel = this.vel.multiplyScalar(-1)
            }
        }
    }

    move() {
        if (this.controllable) {
            this.useKeys()
        }
        this.x = Math.min(innerWidth - this.rad, Math.max(this.rad, this.x + this.vel.x))
        this.y = Math.min(innerHeight - this.rad, Math.max(this.rad, this.y + this.vel.y))

        this.vel = this.vel.multiplyScalar(frictionFactor)
        
        if (Math.abs(this.vel.x) < 0.001) this.vel.x = 0
        if (Math.abs(this.vel.y) < 0.001) this.vel.y = 0
    }

    useKeys() {
        if (keys.a) this.vel.x -= this.accel
        if (keys.d) this.vel.x += this.accel
        if (keys.w) this.vel.y -= this.accel
        if (keys.s) this.vel.y += this.accel
    }

    isOverlapping(ball) {
        return distance(this, ball) <= this.rad + ball.rad;
    }
}

const balls = [
    new Ball(500, 500, 60, true),
    new Ball(200, 600, 40)
]

function animate() {
    requestAnimationFrame(animate)

    clear()
    
    for (const ball of balls) {
        ball.update()
    }
}

animate()