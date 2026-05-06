import { Shape } from "./shape.js";
import { Vector } from "../vector.js";
import { drawArrow, drawLine } from "../utils/drawUtils.js";
import { rotateAroundPoint } from "../utils/mathUtils.js";

export class Polygon extends Shape {
    constructor(vertices) {
        super(vertices)
        
        this.centroid = this.getCentroid()
        this.normals = this.getNormals()
        this.area = this.getArea()
        this.signedArea = this.getArea(false)
    }

    type = 'Polygon'
    
    normalsHidden = false

    getArea(abs = true) {
        let totalArea = 0

        const length = this.vertices.length;

        for (let i = 0; i < length; i++) { //because an 'in' loop has '0', not numbers
            const next = (i + 1) % length

            totalArea += this.vertices[i].cross(this.vertices[next])           
        }

        if (abs) totalArea = Math.abs(totalArea)

        return totalArea / 2
    }

    getCentroid() {
        const A = this.signedArea;
        if (!isFinite(A)) console.warn("Area is not finite:", A)
        if (A === 0) console.warn("Area is zero; invalid polygon winding!")

        const length = this.vertices.length;

        let totalX = 0
        let totalY = 0

        for (let i = 0; i < length; i++) {
            const { x: x0, y: y0 } = this.vertices[i]

            const next = (i + 1) % length

            const { x: x1, y: y1 } = this.vertices[next]

            const crossProd = this.vertices[i].cross(this.vertices[next])

            const diffX = (x0 + x1) * crossProd
            const diffY = (y0 + y1) * crossProd   
            
            totalX += diffX
            totalY += diffY
        }

        return new Vector(totalX, totalY).mult2(1 / (6 * A))
    }

    getNormals() {
        if (!this.vertices) {
            console.warn('No verts??????')
            return [];
        }
        const normals = []
        const length = this.vertices.length;

        for (let i = 0; i < length; i++) {
            const A = this.vertices[i]
            const B = this.vertices[(i + 1) % length]

            const dirVector = B.subtract(A)
            const normal = dirVector.normUnit2()

            normals.push(normal)
        }

        return normals;
    }

    getInertia(mass) {
        let inertia = 0;

        const length = this.vertices.length;

        //Split shape into triangles using centroid
        const massPerTriangle = mass / length;

        for (let i = 0; i < length; i++) {
            const v1 = this.vertices.at(i - 1)

            const v2 = this.vertices[i]

            const centroidToV1 = this.centroid.subtract(v1)
            const centroidToV2 = this.centroid.subtract(v2)

            const triangleInertia = massPerTriangle * (centroidToV1.magSquared() + centroidToV2.magSquared() + centroidToV1.dot(centroidToV2)) / 6

            inertia += triangleInertia
        }

        return inertia;
    }

    colours = ['red', 'green', 'blue', 'orange', 'purple', 'cornflowerblue', 'lime']

    renderNormals(ctx) {
        const length = this.vertices.length;
        for (let i = 0; i < length; i++) {
            const A = this.vertices[i]
            const B = this.vertices[(i + 1) % length]

            const dir = B.subtract(A)

            const midpoint = A.add(dir.mult2(0.5))

            const endpoint = midpoint.add(this.normals[i].multiplyScalar(-50))

            drawLine(ctx, midpoint, endpoint, {colour: this.colours[i]})
        }
    }

    drawBothNormalsAtVerts(ctx) {
        const length = this.vertices.length;
        for (let i = 0; i < length; i++) {
            const A = this.vertices[i]

            const endpoint = A.add(this.normals[i].multiplyScalar(-50))

            drawLine(ctx, A, endpoint, {colour: this.colours[i]})

            const normal2 = this.normals.at(i - 1).multiplyScalar(-50)

            const endpoint2 = A.add(normal2)

            drawLine(ctx, A, endpoint2, {colour: this.colours[i]})
        }
    }

    draw(ctx) {
        super.draw(ctx)

        if (this.drawNormals) this.renderNormals(ctx)        
    }

    rotate(angle) {
        super.rotate(angle)
        this.normals = this.getNormals()
        //this.rotateNormals(angle)
    }

    rotateNormals(angle) {
        const sin = Math.sin(angle)
        const cos = Math.cos(angle)

        for (let n of this.normals) {

            const x = n.x * cos - n.y * sin;
            const y = n.x * sin + n.y * cos;

            n.set(x, y)
        }
    }

    move(deltaVector) {
        super.move(deltaVector)
        //this.normals.forEach(n => n.add2(deltaVector))
    }

    containsOld(point) {
        // Infinite ray to the right - count intersections
        let intersects = 0;
        const length = this.vertices.length;
        for (let i = 0; i < length; i++) {
            const A = this.vertices[i]
            const B = this.vertices[(i + 1) % length]

            const topY = Math.max(A.y, B.y)
            const bottomY = Math.min(A.y, B.y)

            if (point.y > topY) continue;
            if (point.y < bottomY) continue;

            // For it to intersect on the right, the segment must have at least one point which is to the right of P. (However, the algorithm still works if Math.min is used, only it is now an infinite ray to the left)
            if (Math.max(A.x, B.x, point.x) != point.x) intersects++
        }

        return intersects % 2 == 1
    }

    contains(point) {
        let inside = false;
        const length = this.vertices.length;
        // Start with the last vertex to avoid the modulo operator
        for (let i = 0, j = length - 1; i < length; j = i++) {
            const A = this.vertices[i];
            const B = this.vertices[j];

            // 1. Check if the point is within the Y-range of the segment
            // 2. Use the cross-product/slope logic to see if the point is to the left of the segment
            const intersect = ((A.y > point.y) !== (B.y > point.y)) &&
                (point.x < (B.x - A.x) * (point.y - A.y) / (B.y - A.y) + A.x);

            if (intersect) inside = !inside;
        }
        return inside;
    }
}