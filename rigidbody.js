import { drawArrow } from "./utils/drawUtils.js";
import { Vector } from "./vector.js";

const eps = 0.00001;

export class Rigidbody {
    constructor(shape, mass, material, motorisedRotation = 0, propulsion = {velocity: undefined, force: undefined}) {
        this.shape = shape;
        this.mass = mass;
        this.initPosition = shape.centroid;

        this.calculateProperties(mass)

        this.material = material;

        this.totalForce = new Vector();
        this.velocity = new Vector();

        this.totalTorque = 0;
        this.rotVelocity = 0; //rot = rotational

        this.motorisedRotation = motorisedRotation
        this.motorised = Math.abs(motorisedRotation) > 0

        //delta vector to be moved each update
        this.propulsion = propulsion
        this.hasPropulsion = propulsion.force || propulsion.velocity
    }

    calculateProperties(mass) {
        if (mass > eps) {
            this.invMass = 1 / mass;
        }
        else {
            //kinematic
            this.invMass = 0;
            this.shape.fillColour = 'lightblue'
        }

        this.inertia = this.shape.getInertia(mass)

        if (this.inertia > eps) {
            this.invInertia = 1 / this.inertia
        }
        else this.invInertia = 0

        //console.log(this.shape.type, 'Inertia:', this.inertia)
    }

    setMass(mass) {
        this.calculateProperties(mass)
    }

    decay = 0.999

    rotDecay = 0.98

    id = undefined

    static = false

    isBounds = false

    drawVelocity = true

    type = 'rigid'

    addForce(f) {
        this.totalForce.add2(f)
    }

    addVelocity(v) {
        this.velocity.add2(v)
    }

    addTorque(n) {
        this.totalTorque += n
    }

    addRotVelocity(n) {
        this.rotVelocity += n
    }

    setVelocity(v) {
        this.velocity.copy(v)
    }

    setRotVelocity(n) {
        this.rotVelocity = n
    }

    setMotorisedRotation(n) {
        this.motorisedRotation = n
        this.motorised = Math.abs(n) > 0
    }

    setMotorForce(v) {
        this.motorForce = v
    }

    setMotorVelocity(v) {
        this.motorVelocity = v
    }

    addForceAtPoint(point, f) {
        const dir = point.subtract(this.shape.centroid)
        this.addForce(f)
        const rot = dir.cross(f)
        this.addTorque(rot)
    }

    addForceAtAnchor(id, f) {
        const point = this.shape.anchors.get(id)
        this.addForceAtPoint(point, f)
    }

    // a = F / m

    addVelocityAtPoint(point, v) {
        const force = v.multiplyScalar(this.mass)
        this.addForceAtPoint(point, force)
    }

    addVelocityAtAnchor(id, v) {
        const anchor = this.shape.anchors.get(id)
        this.addVelocityAtPoint(anchor, v)
    }

    update(dt) {
        if (this.static) return;
        this.accelerate(dt)
        this.totalForce.set(0, 0)
        this.totalTorque = 0
        this.velocity.mult2(this.decay)
        this.rotVelocity *= this.rotDecay
        //if (this.velocity.magSquared() < 1) this.velocity.set(0,0)
        //if (Math.abs(this.rotVelocity) < 0.01) this.rotVelocity = 0
    }

    render(ctx) {
        this.shape.draw(ctx)

        if (this.drawVelocity && this.velocity.magSquared() > 25) drawArrow(ctx, this.shape.centroid, this.shape.centroid.add(this.velocity), {arrowHeadLength: 10})

        return;

        if (this.isBounds) return;

        ctx.textBaseline = 'middle'
        ctx.fillStyle = 'rgba(61, 91, 146, 0.7)'

        const fontSize = this.shape.radius || Math.min(this.shape.width, this.shape.height) / 2 || 20

        ctx.font = `${fontSize}px Arial`

        ctx.fillText(this.id, this.shape.centroid.x, this.shape.centroid.y)
    }

    accelerate(dt) {
        if (this.motorised) this.doMotors(dt)
        if (this.hasPropulsion) this.doPropulsion(dt)

        // Change below line according to desired movement method
        // Linear movement
        this.semiImplicitEuler(dt)
    }

    doMotors(dt) {
        this.addRotVelocity(this.motorisedRotation * dt)
    }

    doPropulsion(dt) {
        if (this.propulsion.force) this.addForce(this.propulsion.force)
        else if (this.propulsion.velocity) this.addVelocity(this.propulsion.velocity)
    }

    getPosition() {
        return this.initPosition.add(this.displacement) // new vector, keep initPosition just in case
    }

    //Methods of Accelerating - varying levels of accuracy (degree of error scales over time)

    semiImplicitEuler(dt) { //change velocity (add accel), then move shape 
        // (1st-order accuracy)
        const accel = this.totalForce.mult2(this.invMass)
        accel.mult2(dt)
        this.addVelocity(accel)

        const rotAccel = this.totalTorque * this.invInertia;
        this.addRotVelocity(rotAccel * dt)
        
        const deltaPos = this.velocity.multiplyScalar(dt) // need to keep velocity
        this.shape.move(deltaPos)

        const deltaRot = this.rotVelocity * dt;
        this.shape.rotate(deltaRot);
    }

    forwardEuler(dt) { //move shape with initial velocity, then add accel
        // (1st-order accuracy)
        // APPARENTLY UNSTABLE. SEMI-IMPLICIT IS MUCH BETTER.
        // (idk why)
        const deltaPos = this.velocity.multiplyScalar(dt) // need to keep velocity
        this.shape.move(deltaPos)
        
        const accel = this.totalForce.mult2(this.invMass)
        accel.mult2(dt)
        this.addVelocity(accel)

        const deltaRot = this.rotVelocity * dt;
        this.shape.rotate(deltaRot);

        const rotAccel = this.totalTorque * this.invInertia;
        this.addRotVelocity(rotAccel * dt)
    }

    midpointEuler(dt) { //change velocity by half accel, then move shape, then add other half accel
        // (2nd-order accuracy) 
        // easier to eliminate errors by decreasing dt than the 2 above
        const accel = this.totalForce.mult2(this.invMass)
        accel.mult2(0.5 * dt)
        this.addVelocity(accel)

        let rotAccel = this.totalTorque * this.invInertia;
        rotAccel *= 0.5 * dt;
        this.addRotVelocity(rotAccel)

        const deltaPos = this.velocity.multiplyScalar(dt)
        this.shape.move(deltaPos)

        const deltaRot = this.rotVelocity * dt;
        this.shape.rotate(deltaRot)

        this.addVelocity(accel)
        this.addRotVelocity(rotAccel)
    }

    rungeKutta4(dt) { //use multiple for more accuracy
        // 4th-order accuracy
        // used in many physics engines
        // rungeKutta5 and so on do exist, but more intensive
        let k1, k2, k3, k4;

        const computeAccel = (force, invMass) => force.multiplyScalar(invMass)

        //k1
        let accel = computeAccel(this.totalForce, this.invMass)
        k1 = accel.multiplyScalar(dt)

        //k2
        let tempForce = this.totalForce.add(k1.multiplyScalar(0.5))
        accel = computeAccel(tempForce, this.invMass)
        k2 = accel.multiplyScalar(dt)

        //k3
        tempForce = this.totalForce.add(k2.multiplyScalar(0.5))
        accel = computeAccel(tempForce, this.invMass)
        k3 = accel.multiplyScalar(dt)

        //k4
        tempForce = this.totalForce.add(k3.multiplyScalar(0.5))
        accel = computeAccel(tempForce, this.invMass)
        k4 = accel.multiplyScalar(dt)

        //combine to get new velocity
        // (k1 + 2*k2 + 2*k3 + k4) / 6
        const k1_2 = k1.add2(k2.mult2(2))
        const k3_4 = k4.add2(k3.mult2(2))
        const k = k1_2.add2(k3_4)
        const deltaVel = k.mult2(1 / 6.0)

        this.addVelocity(deltaVel)

        const deltaPos = this.velocity.multiplyScalar(dt)
        this.shape.move(deltaPos)
    }

    /* OLD CODE

    accelerate(dt) {        
        const accel = this.totalForce.multiplyScalar(this.invMass || 0)
        const offset = accel.multiplyScalar(dt)
        if (isNaN(offset.x)) {
            console.warn('Not updating velocity, accel is NaN')
            return;
        }
        this.addVelocity(offset)
    }

    move(dt) {
        const deltaVel = this.velocity.multiplyScalar(dt)
        this.displacement = this.displacement.add(deltaVel)
        this.shape.move(deltaVel)
    }
        */

    debug() {
        let str = `Rigidbody { \n   Shape: ${this.shape.type}, \n   Mass: ${this.mass},\n`
        str += '    Force: ' + this.totalForce.debug() + ',\n'
        str += '    Velocity: ' + this.velocity.debug() +'\n'
        str += '    Rotational Velocity: ' + this.rotVelocity + '\n'
        str += '}'

        return str;
    }
}