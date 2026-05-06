import { drawArrow } from "../utils/drawUtils.js";
import { Joint } from "./joint.js";
import { JointConnection } from "./jointConnection.js";

export class ForceJoint extends Joint {
    constructor(body1, body2, anchorId1, anchorId2, strength = 1000) {
        //set strength to <0 for repulsion instead

        super(body1, body2, anchorId1, anchorId2)

        this.strength = strength;

        this.attracting = strength >= 0;
        this.repelling = !this.attracting;
    }

    update() {
        const anchor1 = this.getAnchor1()
        const anchor2 = this.getAnchor2()

        const dir = anchor2.subtract(anchor1)

        dir.unit2()

        dir.mult2(0.5 * this.strength)

        this.body1.addForceAtPoint(anchor1, dir)

        dir.mult2(-1);

        this.body2.addForceAtPoint(anchor2, dir)
    }

    render(ctx) {
        super.render(ctx)
        return;
        // Magnetic attraction/repulsion thing
        this.drawRings(ctx, this.body1.shape.centroid)
        this.drawRings(ctx, this.body2.shape.centroid)
    }

    drawRings(ctx, center) {
    let {x, y} = center;
    let now = Date.now();
    for (let i = 0; i < 5; i++) {
        // Radius depends on time and ring index
        let radius = (now / 10 + i * 50) % 200;
        ctx.strokeStyle = `rgba(255, 0, 0, ${1 - radius / 200})`; // Fade out
        if (!this.repelling) {
            radius = 200 - radius;
            ctx.strokeStyle = `rgba(0, 150, 255, ${1 - radius / 200})`; // Fade out
        }
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.stroke();
    }
    }

    render(ctx) {
        const anchor1 = this.getAnchor1()
        const anchor2 = this.getAnchor2()

        const midpoint = anchor2.subtract(anchor1)

        midpoint.mult2(0.5)

        midpoint.add2(anchor1)

        drawArrow(ctx, anchor1, midpoint, {arrowHeadLength: 10, colour: 'orangered', dash: [5, 5]})

        drawArrow(ctx, anchor2, midpoint, {arrowHeadLength: 10, colour: 'dodgerblue', dash: [5, 5]})
    }
}