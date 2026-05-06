import { Vector } from "../vector.js";
import { Polygon } from "./polygon.js";
import { Circle } from "./circle.js";

export class RegularPolygon extends Polygon {
    constructor(position, numSides, radius, offsetAngle = 0) {
        const vertices = []
        let angle = offsetAngle

        if (numSides < 3 || numSides > 10) {
            console.warn('RegularPolygon: numSides is out of bounds! Try using a thin rectangle or a circle instead.')
        }
        numSides = Math.min(Math.max(3, numSides), 10)
        const deltaAngle = 2 * Math.PI / numSides 

        const v = new Vector()

        for (let i = 0; i < numSides; i++) {
            v.set(Math.cos(angle) * radius, Math.sin(angle) * radius)
            
            vertices.push(position.add(v))

            angle += deltaAngle
        }

        vertices.push(position)
        vertices.push(vertices[vertices.length - 2])

        super(vertices)
        this.numSides = numSides
        this.radius = radius
        this.centroid = position
        this.position = position
        this.area = this.getArea()
    }

    type = 'Polygon'

    getArea() {
        return (this.radius * this.radius) * (this.numSides / 2) * Math.sin( 2 * Math.PI / this.numSides)
    }

    getCentroid() {
        return this.centroid
    }
}