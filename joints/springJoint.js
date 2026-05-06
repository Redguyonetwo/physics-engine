import { drawLine } from "../utils/drawUtils.js";
import { Joint } from "./joint.js";

export class SpringJoint extends Joint {
    constructor(body1, body2, anchorId1, anchorId2, restLength, springiness, damping) {
        super(body1, body2, anchorId1, anchorId2)

        this.restLength = restLength;

        this.currLength = restLength;

        this.springiness = springiness;

        this.damping = damping || Math.sqrt(springiness * (body1.mass + body2.mass));

        this.stretch = 0;
    }

    update() {
        const anchor1 = this.getAnchor1()
        const anchor2 = this.getAnchor2()

        const dir = anchor2.subtract(anchor1)

        this.currLength = dir.magnitude()

        dir.mult2(1 / this.currLength) // Avoid doing magnitude() twice

        this.stretch = this.currLength - this.restLength

        const springForce = this.stretch * this.springiness

        const deltaVel = this.body2.velocity.subtract(this.body1.velocity)

        const alongDir = deltaVel.dot(dir)

        const dampingForce = alongDir * this.damping;

        dir.mult2(springForce + dampingForce)

        this.body1.addForceAtPoint(anchor1, dir)

        dir.mult2(-1)

        this.body2.addForceAtPoint(anchor2, dir)
    }

    render(ctx) {
        const anchor1 = this.getAnchor1()
        const anchor2 = this.getAnchor2()
        const ratio = Math.min(3, Math.max(0.1, this.currLength / this.restLength))

        const dash = [10 * ratio, 10 * ratio]

        const colour = this.currLength >= this.restLength ? "#4aa3ff" : "#ff6b6b"

        drawLine(ctx, anchor1, anchor2, {colour, dash})
    }
}