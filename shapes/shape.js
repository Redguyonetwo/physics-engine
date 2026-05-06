import { drawPoint } from "../utils/drawUtils.js"
import { rotateAroundPoint } from "../utils/mathUtils.js"
import { Vector } from "../vector.js"

export class Shape {
    constructor(vertices) {
        if (vertices.length == 0) {
            console.error('Shape: Attempted to create a shape with no vertices!')
            return
        }
        this.vertices = vertices

        if (new.target === Shape) {
            throw new TypeError("Cannot use Shape directly for instantiation! Try using a Polygon instead.")
        }

        this.bounds = this.getBounds(vertices[0])

        this.anchors = new Map()

        this.rotation = 0
    }

    drawNormals = false

    drawVertices = false

    drawAnchors = true

    drawCentroid = false

    fillColour = 'rgba(100, 149, 237, 0.3)'

    defaultFillColour = 'rgba(100, 149, 237, 0.3)'

    draw(ctx) {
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

        if (this.drawVertices) {
            this.vertices.forEach(v => {
                drawPoint(ctx, v, 5, 'red')
            })
        }

        if (this.drawCentroid) {
            drawPoint(ctx, this.centroid, 5, 'blue')
        }

        if (this.drawAnchors) {
            for (const [id, anchor] of this.anchors) {
                drawPoint(ctx, anchor, 5, 'green')
            }
        }

        return;

        const bounds = this.getBounds()
        
        const diff = bounds.max.subtract(bounds.min)

        ctx.strokeStyle = 'red'
        ctx.lineWidth = 5

        ctx.strokeRect(bounds.min.x, bounds.min.y, diff.x, diff.y)
    }

    move(deltaVector) {
        for (let i = 0; i < this.vertices.length; i++) {
            this.vertices[i].add2(deltaVector)
        }
        this.centroid.add2(deltaVector)

        this.bounds.min.add2(deltaVector)
        this.bounds.max.add2(deltaVector)

        for (const [key, value] of this.anchors) {
            this.anchors.set(key, value.add2(deltaVector))
        }
    }

    rotate(angle) {
        for (let i = 0; i < this.vertices.length; i++) {
            this.vertices[i] = rotateAroundPoint(this.vertices[i], this.centroid, angle)
        }

        for (const [id, anchor] of this.anchors) {
            this.anchors.set(id, rotateAroundPoint(anchor, this.centroid, angle))
        }

        this.bounds = this.getBounds()

        this.rotation += angle
    }

    getBounds() {
        const xs = this.vertices.map(v => v.x)
        const ys = this.vertices.map(v => v.y)

        const min = new Vector(Math.min(...xs), Math.min(...ys))
        const max = new Vector(Math.max(...xs), Math.max(...ys))

        return { min, max, size: max.subtract(min) }
    }

    createAnchor(localPos) {
        const id = this.anchors.size;
        let pos = this.getCentroid().add(localPos)
        //pos = rotateAroundPoint(pos, this.centroid, this.rotation)
        this.anchors.set(id, pos)
        console.log('anchor' + id, 'created!')
        return id;
    }

    removeAnchor(id) {
        const wasRemoved = this.anchors.delete(id)

        if (!wasRemoved) {
            console.log("Shape's anchor", id, 'does not exist. :(')
        }

        return wasRemoved
    }

    getAnchor(id) {
        return this.anchors.get(id)
    }
}