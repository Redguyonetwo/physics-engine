import { drawLine } from "../utils/drawUtils.js";

export class JointConnection {
    constructor(body1, body2, anchorId1, anchorId2) {
        this.body1 = body1;
        this.body2 = body2;
        this.anchorId1 = anchorId1;
        this.anchorId2 = anchorId2;
    }

    render(ctx) {
        const anchor1 = this.body1.shape.getAnchor(this.anchorId1)
        const anchor2 = this.body2.shape.getAnchor(this.anchorId2)

        drawLine(ctx, anchor1, anchor2, {dash: [5, 5]})
    }
}