import { Circle } from "./shapes/circle.js"
import { Material } from "./material.js"
import { Rigidbody } from "./rigidbody.js"
import { Vector } from "./vector.js"
import { SpringJoint } from "./joints/springJoint.js"

export class Softbody {
    constructor(vertices, mass, material = new Material(), springiness) {
        this.vertices = vertices
        this.rigidParticles = []

        const subMass = mass / vertices.length

        this.anchorIds = []

        const vec = new Vector()

        for (const v of vertices) {
            const circle = new Circle(v, 10)
            const anchor = circle.createAnchor(vec)
            this.anchorIds.push(anchor)
            const body = new Rigidbody(circle, subMass, material)
            this.rigidParticles.push(body)
        }

        this.springs = []

        for (let i = 0; i < this.rigidParticles.length; i++) {
            for (let j = i + 1; j < this.rigidParticles.length; j++) {
                const body1 = this.rigidParticles[i]
                const body2 = this.rigidParticles[j]
                const anchor1 = this.anchorIds[i]
                const anchor2 = this.anchorIds[j]
                const dist = body2.shape.centroid.subtract(body1.shape.centroid).magnitude()
                const joint = new SpringJoint(body1, body2, anchor1, anchor2, dist, springiness)
                this.springs.push(joint)
            }
        }
    }

    fillColour = 'rgba(100, 149, 237, 0.3)'

    defaultFillColour = 'rgba(100, 149, 237, 0.3)'

    type = 'soft'

    render(ctx) {
        ctx.beginPath()
        ctx.moveTo(this.vertices[0].x, this.vertices[0].y)

        for (let i = 1; i < this.vertices.length; i++) {
            ctx.lineTo(this.vertices[i].x, this.vertices[i].y)
        }
        ctx.lineTo(this.vertices[0].x, this.vertices[0].y)

        if (this.fillColour) {
            ctx.fillStyle = this.fillColour
            ctx.fill()
        }
        
        ctx.strokeStyle = 'black'
        ctx.lineWidth = 3
        ctx.stroke()
    }

    addForce(f) {
        for (const p of this.rigidParticles) p.addForce(f)
    }

    addVelocity(v) {
        for (const p of this.rigidParticles) p.addVelocity(v)
    }
}