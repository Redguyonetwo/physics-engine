import { drawLine } from "../utils/drawUtils.js";

export class Joint {
    constructor(body1, body2, anchorId1, anchorId2) {
        this.body1 = body1;
        this.body2 = body2;
        this.anchorId1 = anchorId1;
        this.anchorId2 = anchorId2;

        if (new.target === Joint) {
            throw new TypeError('Cannot instantiate Joint directly. Try using a ForceJoint or a Spring.')
        }
    }

    getAnchor1() {
        return this.body1.shape.getAnchor(this.anchorId1)
    }

    getAnchor2() {
        return this.body2.shape.getAnchor(this.anchorId2)
    }

    render(ctx) {
        const anchor1 = this.getAnchor1()
        const anchor2 = this.getAnchor2()

        drawLine(ctx, anchor1, anchor2, {dash: [5, 5]})
    }
}