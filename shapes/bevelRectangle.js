import { Rectangle } from "./rectangle.js";
import { Vector } from "../vector.js";

export class BevelRectangle extends Rectangle {
    constructor(position, width, height, bevelAmt = 0.1) { // decimal value
        super(position, width, height)

        const minDimension = Math.min(width, height)

        const bevel = minDimension * bevelAmt

        const bevelX = new Vector(bevel, 0)

        const bevelY = bevelX.switch()

        const [ topLeft, topRight, bottomRight, bottomLeft ] = this.vertices;

        const topLeft1 = topLeft.add(bevelY)
        const topLeft2 = topLeft.add2(bevelX)

        const topRight1 = topRight.subtract(bevelX)
        const topRight2 = topRight.add2(bevelY)

        const bottomRight1 = bottomRight.subtract(bevelY)
        const bottomRight2 = bottomRight.subtract2(bevelX)

        const bottomLeft1 = bottomLeft.add(bevelX)
        const bottomLeft2 = bottomLeft.subtract2(bevelY)

        this.vertices = [topLeft1, topLeft2, topRight1, topRight2, bottomRight1, bottomRight2, bottomLeft1, bottomLeft2]

        this.bevelArea = 0.5 * bevel * bevel
    }

    getArea() {
        return super.getArea() - 4 * this.bevelArea
    }

    getInertia(mass) {
        let inertia = 0;

        const length = this.vertices.length;

        //Split shape into triangles using centroid
        const massPerTriangle = mass / length;


        for (let i = 0; i < length; i++) {
            const v1 = this.vertices.at(i - 1)

            const v2 = this.vertices[i]

            const v1ToCentroid = this.centroid.subtract(v1)
            const v2ToCentroid = this.centroid.subtract(v2)

            const triangleInertia = massPerTriangle * (v1ToCentroid.magSquared() + v2ToCentroid.magSquared() + v1ToCentroid.dot(v2ToCentroid)) / 6

            inertia += triangleInertia
        }

        return inertia;
    }
}