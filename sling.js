import { Simulation } from "./simulation.js"
import { Shape } from "./shapes/shape.js"
import { Circle } from "./shapes/circle.js"
import { Rectangle } from "./shapes/rectangle.js"
import { Polygon } from "./shapes/polygon.js"
import { Vector } from "./vector.js"
import { RegularPolygon } from "./shapes/regularPolygon.js"
import { BevelRectangle } from "./shapes/bevelRectangle.js"
import { drawArrow, drawLine, drawPoint } from "./utils/drawUtils.js"
import { Rigidbody } from "./rigidbody.js"
import { Material } from "./material.js"

const canvas = document.getElementById('canvas')

canvas.width = window.innerWidth
canvas.height = window.innerHeight

const ctx = canvas.getContext('2d')

let lastTime = performance.now();

const simSpeed = 1

const simMargin = 100 // px

export const pixelsPerMetre = 10;

const ball = new Circle(
    new Vector(300, 700),
    10
)

const frictionlessMat = new Material(1, 0)

const ballBody = new Rigidbody(
    ball,
    1,
    frictionlessMat
)
/*
ballBody.addVelocity(
    new Vector(4, 3).unitVector().multiplyScalar(500)
)
    */

ballBody.decay = 1
ballBody.rotDecay = 0

const bodies = [ballBody]

const blockSize = 50
const gap = 5
const blockSpacing = blockSize + gap

const blockMat = new Material()

const bottomGap = 200

// how many fit
const columns = Math.floor((window.innerWidth - simMargin) / blockSpacing)
const rows = Math.floor((window.innerHeight - simMargin - bottomGap) / blockSpacing)

// actual grid size
const gridWidth = columns * blockSpacing - gap
const gridHeight = rows * blockSpacing - gap

// centered margins
const xMargin = (window.innerWidth - gridWidth) / 2
const yMargin = (window.innerHeight - gridHeight - bottomGap) / 2

for (let i = 0; i < columns; i++) {
    for (let j = 0; j < rows; j++) {
        const x = xMargin + i * blockSpacing + blockSize / 2
        const y = yMargin + j * blockSpacing + blockSize / 2

        const rect = new BevelRectangle(
            new Vector(x, y),
            blockSize,
            blockSize
        )

        const body = new Rigidbody(rect, 1, blockMat)
        body.addRotVelocity(Math.random() * 2 - 1)
        bodies.push(body)
    }
}


const sim = new Simulation(bodies, simMargin, {boundsMat: frictionlessMat})

sim.bodies.forEach(b => {
    console.log('bodyshape', b.shape?.type || 'None?????')
})

//sim.gravity.set(0, 0)

window.addEventListener('contextmenu', (e) => e.preventDefault())

window.addEventListener('keydown', sim.onKeyDown)

window.addEventListener('keyup', sim.onKeyUp)

window.addEventListener('mousemove', sim.onMouseMove)

window.addEventListener('mousedown', sim.onMouseDown)

window.addEventListener('mouseup', sim.onMouseUp)

canvas.addEventListener('mouseleave', () => {sim.mouse.hidden = true})

canvas.addEventListener('mouseenter', () => {sim.mouse.hidden = false})

function clear() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
}

function simulate(dt) {
    //console.log(dt)
    dt *= simSpeed
    sim.update(dt, ctx)
    sim.render(ctx)

    /*
    drawArrow(
        ctx,
        ball.centroid,
        ball.centroid.add(ballBody.velocity)
    )
    drawLine(
    ctx,
    new Vector(simMargin / 2, heightThing),
    new Vector(window.innerWidth - simMargin / 2, heightThing),
    {colour: 'red'}
)
    */

    //console.log(ballBody.velocity.magSquared())
}

function mainLoop(timestamp) {
    requestAnimationFrame(mainLoop)

    if (!timestamp) {
        console.warn('No timestamp given.')
        timestamp = 0;
    }

    let dt = (timestamp - lastTime) / 1000

    clear()

    simulate(dt)

    ctx.font = '40px Arial'
    ctx.fillStyle = 'black'
    ctx.fillText(Math.round(1/dt) + 'fps', 700, 50)

    ctx.strokeStyle = 'black'
    ctx.fillStyle = 'black'
    ctx.lineWidth = 3
    ctx.textAlign = 'center'
    ctx.font = '20px Arial'

    for (let i = 0; i < 5; i++) {
        const offset = i * 100

        ctx.beginPath()
        ctx.rect(10 + offset, 10, 50, 20)
        ctx.stroke()
        ctx.closePath()
        ctx.fillText(i * 2, 10 + offset, 50)

        ctx.beginPath()
        ctx.rect(60 + offset, 10, 50, 20)
        ctx.stroke()
        ctx.fill()
        ctx.fillText(i * 2 + 1, 60 + offset, 50)
    }

    ctx.fillText('10m', 10 + 5 * 100, 50)

    lastTime = timestamp
}

requestAnimationFrame(mainLoop)