import { drawArrow, drawPoint } from "./utils/drawUtils.js"
import { Vector } from "./vector.js"
import { playSound } from "./sound.js"

export class CollisionManifold {
    static pool = []

    static get(depth, normal, penetrationPoint) {
        // Use a manifold that has already been created to save the need to delete it and make another
        if (this.pool.length > 0) {
            const m = this.pool.pop();
            m.set(depth, normal, penetrationPoint)
            return m;
        }
        return new CollisionManifold(depth, normal, penetrationPoint);
        // Don't need to add new one to pool yet - will do when recycled
    }

    constructor(depth, normal, penetrationPoint) {
        this.depth = depth
        this.normal = normal
        this.penetrationPoint = penetrationPoint
    }

    body1 = undefined
    body2 = undefined

    setBodies(body1, body2) {
        this.body1 = body1
        this.body2 = body2
        if (!body1 || !body2) return;
        const shape1 = body1.shape.type.toLowerCase()
        const shape2 = body2.shape.type.toLowerCase()
        this.type = `${shape1}-${shape2}`
        this.totalInvMass = body1?.invMass + body2?.invMass
    }

    set(depth, normal, penetrationPoint) {
        this.depth = depth
        this.normal = normal
        this.penetrationPoint = penetrationPoint
    }

    resolveCollision(iteration) {
        if (!this.body1 || !this.body2) return;

        if (this.body1.invMass == 0 && this.body2.invMass == 0) return;

        
        if (this.body1.sleeping && this.body2.sleeping) return;

        // Rotational impulse

        const penetrationToCentroid1 = this.penetrationPoint.subtract(this.body1.shape.centroid)
        const penetrationToCentroid2 = this.penetrationPoint.subtract(this.body2.shape.centroid)

        const rotationCentroid1 = penetrationToCentroid1.normal().mult2(this.body1.rotVelocity)
        const rotationCentroid2 = penetrationToCentroid2.normal().mult2(this.body2.rotVelocity)

        const velocity1 = this.body1.velocity.add(rotationCentroid1)
        const velocity2 = this.body2.velocity.add(rotationCentroid2)

        // Linear impulse (single force from centroid, no rotation)


        const relativeVel = velocity2.subtract2(velocity1)
        //console.log('relativeVel', relativeVel.debug())
        
        const proj = relativeVel.dot(this.normal)
        //console.log('Velocity along collision normal:', proj)

        if (proj > 0) return;
        //console.log('totalinv', totalInvMass)
        /*
        const impactSpeed = Math.abs(proj);
        const soundThreshold = 1.5; // Ignore speeds lower than this (rolling/jitter)

        if (impactSpeed > soundThreshold) {
            console.log('bonk')
            playSound()
        }
            */

        const e1 = this.body1.material.bounce
        const e2 = this.body2.material.bounce

        const elasticTop = 2 * e1 * e2

        const elasticBottom = e1 + e2

        let collisionElasticity;

        if (elasticBottom != 0) collisionElasticity = elasticTop / elasticBottom;

        else collisionElasticity = 0;

        const crossNormal1 = penetrationToCentroid1.cross(this.normal)
        const crossNormal2 = penetrationToCentroid2.cross(this.normal)

        const invInertia1 = this.body1.invInertia;
        const invInertia2 = this.body2.invInertia;

        const totalCross = (crossNormal1 ** 2 * invInertia1) + (crossNormal2 ** 2 * invInertia2)

        const impulse = (-(1 + collisionElasticity) * proj) / (this.totalInvMass + totalCross);
        const impulseVector = this.normal.multiplyScalar(impulse)

        const body1Impulse = impulseVector.multiplyScalar(-this.body1.invMass)
        const body2Impulse = impulseVector.mult2(this.body2.invMass)

        this.body1.addVelocity(body1Impulse)
        this.body2.addVelocity(body2Impulse)
        const dampener = 1 // 0.75 // not realistic (momentum should be conserved), but feels better (no jittery rotation on stabilise)

        this.body1.addRotVelocity(-crossNormal1 * impulse * invInertia1 * dampener)
        this.body2.addRotVelocity(crossNormal2 * impulse * invInertia2 * dampener)

        // friction
        const f1 = this.body1.material.friction
        const f2 = this.body2.material.friction

        const top = (2 * f1 * f2)
        const bottom = f1 + f2

        if (bottom == 0) return; // don't need to calculate anything - friction of 0 means nothing will happen

        const friction = top / bottom;

        const projVel = this.normal.multiplyScalar(relativeVel.dot(this.normal))

        let tangent = projVel.subtract2(relativeVel) // negative direction of frictional force

        if (tangent.magSquared() > 0) { //could be 0 length, then divide by 0 = err
            tangent.unit2()
            //drawArrow(ctx, this.body1.shape.centroid, this.body1.shape.centroid.add(tangent.multiplyScalar(100)), 10)
        }

        const crossTangent1 = penetrationToCentroid1.cross(tangent)
        const crossTangent2 = penetrationToCentroid2.cross(tangent)

        const totalCrossTangent = (crossTangent1 ** 2 * invInertia1) + (crossTangent2 ** 2 * invInertia2)

        let frictionalImpulse = (-(1 + collisionElasticity) * relativeVel.dot(tangent) * friction) / (this.totalInvMass + totalCrossTangent)

        if (frictionalImpulse > impulse) frictionalImpulse = impulse

        const frictionVector = tangent.mult2(frictionalImpulse)

        const body1Friction = frictionVector.multiplyScalar(-this.body1.invMass)
        const body2Friction = frictionVector.mult2(this.body2.invMass)

        this.body1.addVelocity(body1Friction)
        this.body2.addVelocity(body2Friction)

        const frictionDampener = 1 //0.75

        this.body1.addRotVelocity(-crossTangent1 * frictionalImpulse * invInertia1 * frictionDampener)
        this.body2.addRotVelocity(crossTangent2 * frictionalImpulse * invInertia2 * frictionDampener)
    }

    correctPosition() {
        if (!this.body1 || !this.body2) return;

        const percentage = 0.5 // percentage pushed out every update
        
        let correctionAmt = (this.depth / this.totalInvMass) 
        // so in a collision with one heavier and one lighter, the lighter one will be more corrected
        
        if (correctionAmt < 1e-6) return;

        correctionAmt *= percentage

        const correctionVector = this.normal.multiplyScalar(correctionAmt)

        const correctionBody1 = correctionVector.multiplyScalar(-this.body1.invMass)
        const correctionBody2 = correctionVector.mult2(this.body2.invMass)

        // Directly change position, not adding velocity
        if (this.body1.mass > 0) this.body1.shape.move(correctionBody1)
        if (this.body2.mass > 0) this.body2.shape.move(correctionBody2)
    }

    render(ctx) {
        const end = this.penetrationPoint.add(this.normal.multiplyScalar(this.depth * 10))
        drawArrow(ctx, this.penetrationPoint, end)
        drawPoint(ctx, this.penetrationPoint, 5, 'orange')
    }

    recycle() {
        //Set bodies to nothing
        this.setBodies()

        // Return to pool
        CollisionManifold.pool.push(this)
    }
}