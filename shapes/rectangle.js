import { Polygon } from "./polygon.js";
import { Vector } from "../vector.js";

export class Rectangle extends Polygon {
    constructor(position, width, height) {
        const wVector = new Vector(width / 2, 0)
        const hVector = new Vector(0, height / 2)

        super([
            position.subtract(wVector).subtract2(hVector), //top left
            position.add(wVector).subtract2(hVector), //top right
            position.add(wVector).add2(hVector), //bottom right
            position.subtract(wVector).add2(hVector) //bottom left
        ])
        this.position = position
        this.width = width
        this.height = height
        this.centroid = this.getCentroid()
        this.area = this.getArea()
    }

    type = 'Polygon'

    getArea() {
        return this.width * this.height
    }

    getCentroid() {
        return this.position?.clone()
    }

    getInertia(mass) {
        return mass * (this.width * this.width + this.height * this.height) / 12;
    }

    move(deltaVector) {
        super.move(deltaVector)
        this.position.add2(deltaVector)
    }
}