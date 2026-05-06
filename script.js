import { Simulation } from "./simulation.js"
import { Circle } from "./shapes/circle.js"
import { Rectangle } from "./shapes/rectangle.js"
import { Polygon } from "./shapes/polygon.js"
import { Vector } from "./vector.js"
import { RegularPolygon } from "./shapes/regularPolygon.js"
import { BevelRectangle } from "./shapes/bevelRectangle.js"
import { drawPoint } from "./utils/drawUtils.js"
import { Rigidbody } from "./rigidbody.js"
import { Material } from "./material.js"
import { JointConnection } from "./joints/jointConnection.js"
import { ForceJoint } from "./joints/forceJoint.js"
import { SpringJoint } from "./joints/springJoint.js"
import { Softbody } from "./softbody.js"

const canvas = document.getElementById('canvas')

canvas.width = window.innerWidth
canvas.height = window.innerHeight

const ctx = canvas.getContext('2d')

let lastTime = performance.now();

const simMargin = 60 // px

export const pixelsPerMetre = 20;

// Motorised Rotation

const slideRect = new Rectangle(
    new Vector(300, 500),
    500,
    50
)

slideRect.rotate(-0.3)

const slideBody = new Rigidbody(slideRect, 1, new Material())

const bodies = []
const joints = []
let balls = 0
let shouldAdd = true
const mat = new Material()

//bodies.push(pressBody)

/* Motorised Rotation
const grippyMat = new Material(0.8, 0.9)

const ball = new Circle(
    new Vector(300, 300),
    30
)

const motorisedRotation = 20

const ballBody = new Rigidbody(
    ball,
    ball.getArea(),
    grippyMat,
    motorisedRotation
)

const ball2 = new Circle(
    new Vector(200, 400),
    30
)

const ballBody2 = new Rigidbody(
    ball2, 
    ball2.getArea(),
    grippyMat,
    motorisedRotation
)
*/

//* Blocks

function blockStressTest(blockSize = 50, gap = 5, bottomGap = 200, isRect = true) {
    const blockShapes = []
    const blockBodies = []

    const blockSpacing = blockSize + gap

    if (!isRect) blockSize *= 0.5

    const shapeType = isRect ? Rectangle : Circle;

    // how many fit
    const columns = Math.floor((window.innerWidth - simMargin) / blockSpacing)
    const rows = Math.floor((window.innerHeight - simMargin - bottomGap) / blockSpacing)

    // actual grid size
    const gridWidth = columns * blockSpacing - gap
    const gridHeight = rows * blockSpacing - gap

    // centered margins
    const xMargin = (window.innerWidth - gridWidth) / 2 + 1
    const yMargin = (window.innerHeight - gridHeight - bottomGap) / 2

    for (let i = 0; i < columns; i++) {
        for (let j = rows; j > 0; j--) {
            const x = xMargin + i * blockSpacing + blockSize / 2
            const y = yMargin + j * blockSpacing + blockSize / 2

            const rect = new shapeType(
                new Vector(x, y),
                blockSize,
                blockSize
            )

            blockShapes.push(rect)
        }
    }

    blockShapes.forEach((s, i) => {
        const body = new Rigidbody(s, s.getArea(), mat)
        blockBodies.push(body)
    })

    return blockBodies;
}

function pyramidStressTest(height = 30, blockSize = 20, isRect = false, xOffset = -100, yOffset = -50) {
    const bodies = []

    const topOffset = canvas.height - simMargin / 2 - height * blockSize + yOffset

    const shapeType = isRect ? Rectangle : Circle;

    for (let i = 0; i < height; i++) {
        for (let j = height; j >= height - i; j--) {
            const x = blockSize * i + j * (blockSize / 2) + xOffset
            const y = blockSize * j + topOffset

            const shape = new shapeType(
                new Vector(x, y),
                isRect ? blockSize : blockSize * 0.5,
                blockSize
            )

            const body = new Rigidbody(shape, 1, mat)

            bodies.push(body)
        }
    }

    return bodies;
} 

/* Performance Test (Kinda a fluid simulation)

const poly = new RegularPolygon(
    new Vector(300, 200),
    5,
    70
)

function randomBetween(min, max) {
    return min + Math.random() * (max - min)
}

const shapes = [poly]

// Smallest stable radius found rn is 8px

const radius = 10
const spacing = radius + 1

const columns = 500 / radius
const rows = 100 / radius

// Doesn't matter if # columns or # rows are non-integers - this logic will floor it
let numCircles = 0

for (let i = 0; i < columns; i++) {
    for (let j = 0; j < rows; j++) {
        const x = simMargin + (i + 1) * spacing
        const y = simMargin + (j + 1) * spacing

        const circle = new Circle(
            new Vector(x, y),
            radius,
            radius
        )

        shapes.push(circle)

        numCircles ++
    }
}

console.log("Number of 'particles':", numCircles)
*/

/* Rotational Testing

const rect = new RegularPolygon(
    new Vector(300, 200),
    3,
    100
)

const rect2 = new RegularPolygon(
    new Vector(400, 500),
    5,
    100
)

rect2.rotate(0.01)

const rect3 = new RegularPolygon(
    new Vector(500, 100),
    11,
    100
)

const shapes = [rect, rect2, rect3]

const mat = new Material()

const bodies = []

//const bodies = circles.map(c => new Rigidbody(c, 1, mat))

shapes.forEach(c => {
    const body = new Rigidbody(c, 1, mat)
    //body.decay = 1
    bodies.push(body)
})
*/

/* DVD Logo
const rect = new Rectangle(
    new Vector(300, 400),
    150,
    100
)

const body = new Rigidbody(rect, 1, new Material())
body.decay = 1

const bodies = [body]
*/

const sim = new Simulation(bodies, joints, simMargin, {collisionMethod: 2})

window.sim = sim

window.Vector = Vector

//const blockBodies = blockStressTest(40, 5, 10, false)
//sim.addBody(...blockBodies)
/*
const joint = new ForceJoint(body, body2, anchorId1, anchorId2, 5000)

//sim.addJoint(joint)

const centroidAnchorId = rect.createAnchor(new Vector())

for (const boundingBody of sim.bodies) {
    const anchorId = boundingBody.shape.createAnchor(new Vector())

    const joint = new ForceJoint(body, boundingBody, centroidAnchorId, anchorId, 50000)
    sim.addJoint(joint)
}
*/

/*
const circle = new Circle(
    new Vector(window.innerWidth / 2, 300),
    50
)

const rect = new Rectangle(
    new Vector(window.innerWidth / 2, 500),
    200,
    50
)

rect.rotate(0.1)

const circleBody = new Rigidbody(circle, circle.area, mat)

const rectBody = new Rigidbody(rect, rect.area, mat)

setTimeout(() => {console.log(circleBody.debug())}, 5000)

sim.addBody(rectBody, circleBody)

const offset = new Vector()

const circleCentroidId = circle.createAnchor(offset)

offset.set(75, 0)

const rectAnchor1 = rect.createAnchor(offset)

offset.mult2(-1)

const rectAnchor2 = rect.createAnchor(offset)

const strength = 1000

const spring1 = new SpringJoint(rectBody, circleBody, rectAnchor1, circleCentroidId, 200, strength);

const spring2 = new SpringJoint(rectBody, circleBody, rectAnchor2, circleCentroidId, 200, strength)

sim.addJoint(spring1, spring2)

//sim.addJoint(joint1, joint2)
*/

const radius = 200

const position = new Vector(innerWidth / 2, innerHeight - sim.padding - 350)

//const v = new Vector()

const numSides = 5

const verts = []

let angle = 0

const deltaAngle = 2 * Math.PI / numSides

const sideLength = 2 * radius * Math.sin(deltaAngle / 2)

for (let i = 0; i < numSides; i++) {
    const v = new Vector(Math.cos(angle), Math.sin(angle))

    v.mult2(radius)
    verts.push(position.add(v))

    angle += deltaAngle
}

const test = new Softbody(verts, 5, mat, 10)

//sim.addBody(test)

const shapes = []

for (const vertice of verts) {
    const circle = new Rectangle(vertice, 20, 20)
    shapes.push(circle)
}

const ballBodies = shapes.map(s => new Rigidbody(s, 1, mat))

const anchors = shapes.map(s => s.createAnchor(new Vector(0,0)))

const ballJoints = []

for (let i = 0; i < shapes.length; i++) {
    for (let j = i + 1; j < shapes.length; j++) {
        const body1 = ballBodies[i]
        const body2 = ballBodies[j]
        const anchor1 = anchors[i]
        const anchor2 = anchors[j]
        const dist = body2.shape.centroid.subtract(body1.shape.centroid).magnitude()
        const joint = new SpringJoint(body1, body2, anchor1, anchor2, dist, 10)
        ballJoints.push(joint)
    }
}

//sim.addBody(...ballBodies)
//sim.addJoint(...ballJoints)

const dartPos = new Vector(200, 500)

const monkeyPos = new Vector(500, 300)

const dir = monkeyPos.subtract(dartPos)

dir.unit2()

dir.mult2(200)

const dart = new Circle(dartPos, 20)

const monkey = new Circle(monkeyPos, 40)

const dartBody = new Rigidbody(dart, dart.area, mat)

const monkeyBody = new Rigidbody(monkey, monkey.area, mat)

dartBody.addVelocity(dir)

const chassis = new Rectangle(new Vector(300, 500), 300, 50)

const wheel1 = new Circle(new Vector(200, 600), 20)

const wheel2 = new Circle(new Vector(400, 600), 20)

const chassisBody = new Rigidbody(chassis, chassis.area, mat)

const wheel1Body = new Rigidbody(wheel1, wheel1.area, mat, 20)

const wheel2Body = new Rigidbody(wheel2, wheel2.area, mat, 20)

const anchorId1 = chassis.createAnchor(new Vector(-150, 0))

const anchorId2 = chassis.createAnchor(new Vector(150, 0))

const wheelAnchor1 = wheel1.createAnchor(new Vector())

const wheelAnchor2 = wheel2.createAnchor(new Vector())

const springiness = 1e5;
const damping = 1e4;

const joint1_1 = new SpringJoint(chassisBody, wheel1Body, anchorId1, wheelAnchor1, 100, springiness, damping)

const joint1_2 = new SpringJoint(chassisBody, wheel1Body, anchorId2, wheelAnchor1, 300, springiness, damping)

const joint2_1 = new SpringJoint(chassisBody, wheel2Body, anchorId2, wheelAnchor2, 100, springiness, damping)

const joint2_2 = new SpringJoint(chassisBody, wheel2Body, anchorId1, wheelAnchor2, 300, springiness, damping)

sim.addBody(chassisBody, wheel1Body, wheel2Body)

sim.addJoint(joint1_1, joint1_2, joint2_1, joint2_2)

//sim.addBody(dartBody, monkeyBody)

setTimeout(() => {sim.start()}, 2000)
//sim.start()

setTimeout(() => {
    return;
    console.log('stored', shapes[0].centroid)
    console.log('calc', shapes[0].getCentroid())
    console.log('anchor', shapes[0].getAnchor(0))
    console.log('radDist', shapes[0].vertices[1].subtract(shapes[0].vertices[0]).magnitude())
}, 4000)

function addBall(isCircle = true, distFromTop = 1) {
    let radius = 25
    const x = Math.random() * (sim.width - 2 * sim.padding - radius) + sim.padding + 2 * radius
    const y = sim.padding + 2 * radius + distFromTop

    const shapeType = isCircle ? Circle : Rectangle;

    radius *= (!isCircle) + 1

    const ball = new shapeType(
        new Vector(x, y),
        radius,
        radius
    )

    const ballBody = new Rigidbody(
        ball, 
        1,
        mat
    )

    sim.addBody(ballBody)

    balls++

    if (balls == 1) ballBody.shape.fillColour = 'red'
}

function clear() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
}

function simulate(dt) {
    //console.log(dt)
    sim.update(dt, ctx)
    //bodies[0].shape.fillColour = 'lime'
    sim.render(ctx)
}

const maxDt = 1 / 60

//addBall()

let frames = 0
let lastFPSUpdate = performance.now();
let fps = 60

function mainLoop(timestamp) {
    requestAnimationFrame(mainLoop)

    if (!timestamp) {
        console.warn('No timestamp given.')
        timestamp = 0;
    }

    let dt = (timestamp - lastTime) / 1000

    clear()
    //if (dt < maxDt) addBall()
    //if (balls < 30) addBall(false)
    //if (shouldAdd) addBall()

    if (dt > 0.05) console.warn('big dt', dt)

    frames++

    simulate(Math.min(dt, 0.05))


    // More deterministic? 
    //simulate(1 / 60)

    const now = performance.now()
    const time = now - lastFPSUpdate
    if (time >= 1000) {
        fps = (frames * 1000 / time).toPrecision(2);
        if (shouldAdd) shouldAdd = fps >= 60
        frames = 0
        lastFPSUpdate = now;
    }

    ctx.font = '40px Arial'
    ctx.fillStyle = 'black'

    ctx.fillText(fps + 'fps', canvas.width - 300, 50)

    if (balls > 0) ctx.fillText('Count: ' + balls, canvas.width - 100, 50)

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