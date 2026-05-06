//all operations return new vectors, so have to do v = v.add(w) instead of just v.add(w)

export class Vector {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }

    magnitude() {
        return Math.hypot(this.x, this.y)
    }

    add(v) {
        return new Vector(this.x + v.x, this.y + v.y)
    }

    add2(v) {
        this.x += v.x;
        this.y += v.y;
        return this;
    }

    set(x, y) {
        this.x = x;
        this.y = y;
    }

    subtract(v) {
        return new Vector(this.x - v.x, this.y - v.y)
    }

    subtract2(v) {
        this.x -= v.x;
        this.y -= v.y;
        return this;
    }

    multiplyScalar(k) {
        return new Vector(this.x * k, this.y * k)
    }

    mult2(k) {
        this.x *= k
        this.y *= k

        return this;
    }

    unitVector() {
        return this.multiplyScalar(1 / this.magnitude())
    }

    unit2() {
        this.mult2(1 / this.magnitude())
        return this;
    }

    normal() {
        return new Vector(-this.y, this.x)
    }

    norm2() {
        const temp = this.x;
        this.x = -this.y;
        this.y = temp
        return this;
    }

    normalUnit() {
        return this.unitVector().normal()
    }

    normUnit2() {
        return this.unit2().norm2()
    }

    dot(v) {
        return this.x * v.x + this.y * v.y
    }

    magSquared() {
        return this.dot(this)
    }

    clone() {
        return new Vector(this.x, this.y)
    }

    copy(v) {
        this.x = v.x;
        this.y = v.y;
    }

    cross(v) {
        return this.x * v.y - this.y * v.x;
    }

    debug() {
        return `Vector(${Number(this.x)}, ${Number(this.y)})`
    }

    isEqual(v) {
        return this.x == v.x && this.y == v.y
    }

    gradient() {
        return this.y / this.x; //returns Infinity, not undefined, if x = 0
    }

    angle() {
        return Math.atan(this.gradient())
    }

    angleBetween(v) {
        //cos theta = v dot w / mag v * mag w
        //theta = cos-1 (v dot w / mag v * mag w)
        const top = this.dot(v)
        const bottom = this.magnitude() * v.magnitude()

        return Math.acos(top / bottom)
    }

    isParallel(v) {
        return this.dot(v) == this.magnitude() * v.magnitude()
    }

    isPerpendicular(v) {
        return this.dot(v) == 0
    }

    clampX(min, max) {
        this.x = Math.max(min, Math.min(max, this.x))
    }

    clampY(min, max) {
        this.y = Math.max(min, Math.min(max, this.y))
    }

    clamp(min, max) {
        this.clampX(min, max)
        this.clampY(min, max)
    }

    switch() {
        return new Vector(this.y, this.x)
    }

    switch2() {
        const temp = this.x;
        this.x = this.y;
        this.y = temp
    }
}