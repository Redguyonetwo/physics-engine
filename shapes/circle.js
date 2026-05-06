import { Shape } from "./shape.js";
import { Vector } from "../vector.js";
import { drawPoint } from "../utils/drawUtils.js"

export class Circle extends Shape {
    constructor(position, radius) {
        const pos2 = position.add(new Vector(radius, 0))
        super([position, pos2])
        this.radius = radius
        this.centroid = position.clone()
        this.area = this.getArea()
    }

    type = 'Circle'

    draw(ctx) {
        ctx.beginPath()
        ctx.arc(this.centroid.x, this.centroid.y, this.radius, 0, 2 * Math.PI)
        if (this.fillColour) {
            ctx.fillStyle = this.fillColour
            ctx.fill()
        }
        ctx.strokeStyle = 'black'
        ctx.lineWidth = 3
        ctx.stroke()
        
        super.draw(ctx)

        //drawPoint(ctx, this.centroid, 'green')
    }

    getArea() {
        return Math.PI * (this.radius * this.radius);
    }

    getCentroid() {
        return this.centroid
    }

    getInertia(mass) {
        return mass * 0.5 * this.radius * this.radius
    }

    getBounds(centroidIfNeeded) {
        const pos = this.centroid || centroidIfNeeded || undefined;

        if (!pos) return {max: new Vector(0, 0), min: new Vector(0, 0)}

        const minX = pos.x - this.radius;
        const minY = pos.y - this.radius;
        const maxX = pos.x + this.radius;
        const maxY = pos.y + this.radius;

        return {
            max: new Vector(maxX, maxY),
            min: new Vector(minX, minY)
        }
    }

    contains2(point) {
        return point.subtract(this.centroid).magSquared() < this.radius * this.radius
    }

    contains(point) {
        const x = point.x - this.centroid.x;
        const y = point.y - this.centroid.y;

        return x * x + y * y < this.radius * this.radius;
    }
}