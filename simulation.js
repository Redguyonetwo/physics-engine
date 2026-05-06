import * as DrawUtils from './utils/drawUtils.js'
import { Vector } from './vector.js'
import * as CollisionDetection from './collisionDetection.js'
import { Rigidbody } from './rigidbody.js';
import { Rectangle } from './shapes/rectangle.js';
import { Material } from './material.js';
import { pixelsPerMetre } from './script.js';
import { SpatialGrid } from './optimisations/spatialGrid.js';
import { HashGrid } from './optimisations/hashGrid.js';
import { Shape } from './shapes/shape.js';

const O = new Vector(0, 0)

const velocity = 10;
const right = new Vector(velocity, 0)
const left = right.multiplyScalar(-1)
const down = right.switch()
const up = down.multiplyScalar(-1)

export class Simulation {
    constructor(
        bodies = [], 
        joints = [],
        boundarySpacing = 0, 
        {
            boundsMat = new Material(),
            collisionMethod = 2,
            cellSize = 30
        } = {}
    ) {
        /*
        this.onKeyDown = this.onKeyDown.bind(this)
        this.onKeyUp = this.onKeyUp.bind(this)
        this.onMouseDown = this.onMouseDown.bind(this)
        this.onMouseMove = this.onMouseMove.bind(this)
        this.onMouseUp = this.onMouseUp.bind(this)
        */

        this.bodies = []
        this.joints = joints   
        this.nextId = 0 

        this.cellSize = cellSize

        this.initCollisionHelpers(collisionMethod)

        this.width = window.innerWidth - boundarySpacing
        this.height = window.innerHeight - boundarySpacing
        this.padding = boundarySpacing / 2

        this.createBounds(boundsMat)

        this.addBody(...bodies)

        console.log(this.bodies.length - 4 + ' initial bodies')
        
        //setTimeout(() => {console.log(this.grid.getNeighbourBodies(this.bodies[4]))}, 3000)

        this.eventListeners();
        return;
        
    }

    initCollisionHelpers(collisionMethod) {
        console.log('So, you have chosen collision method ' + collisionMethod)
        if (collisionMethod == 0) {
            this.getCollisions = this.getCollisionsBruteforce;
            this.updateGrid = () => {return}
            return;
        }

        if (collisionMethod == 1) {
            // need a custom spatial grid
            this.grid = new HashGrid(this.cellSize)
            this.grid.initialise(window.innerWidth, window.innerHeight, this.bodies)
            this.grid.refresh()

            this.getCollisions = this.getCollisionsSpatialGridNeighbours;
            this.updateGrid = this.grid.refresh;

            return;
        }

        // default - use Map spatial grid (fastest) (collisionMethod = 2)
        this.grid = new Map()
        this.getCollisions = this.getCollisionsOptimised;
        this.updateGrid = () => {return}
    }

    eventListeners() {
        window.addEventListener('contextmenu', (e) => e.preventDefault())
        
        window.addEventListener('keydown', (e) => {this.onKeyDown(e)})
        
        window.addEventListener('keyup', (e) => {this.onKeyUp(e)})
        
        window.addEventListener('mousemove', (e) => {this.onMouseMove(e)})
        
        window.addEventListener('mousedown', (e) => {this.onMouseDown(e)})
        
        window.addEventListener('mouseup', (e) => {this.onMouseUp(e)})
        
        canvas.addEventListener('mouseleave', () => {this.mouse.hidden = true})
        
        canvas.addEventListener('mouseenter', () => {this.mouse.hidden = false})
    }

    keys = {}
    mouse = {
        position: new Vector(100, 100), 
        down: [false, false, false], 
        hidden: true
    }
    collisions = []
    gravity = new Vector(0, 9.81 * pixelsPerMetre)
    subDt = 1/120
    selectedBody = undefined;
    selectedPos = undefined;
    selectedAnchorId = undefined;
    selectedPosInitial = undefined;
    playing = false;

    update(dt, ctx) {
        if (!this.playing) return;
        const substeps = 3 //Math.ceil(dt / this.subDt)
        const subDt = dt / substeps

        for (let x = 0; x < substeps; x++) {
            this._update(subDt, ctx)
        }
    }

    _update(dt, ctx) { //physics timestep
        this.collisions.length = 0
        this.handleInput()
        for (const joint of this.joints) {
            joint.update()
            continue;
            joint.updateConnection1()
            joint.updateConnection2()
        }
        for (const body of this.bodies) {
            body.addForce(body.gravForce)
            body.update(dt)
        }

        //console.log(this.bodies[0].debug())

        this.updateGrid()

        const collisionIterations = 5

        for (let x = 0; x < collisionIterations; x++) {
            this.doCollisions(x)
        }
    }

    doCollisions(iteration) {
        const collisions = this.getCollisions()

        this.numCollisions = collisions.length

        if (collisions.length < 1) return;

        collisions.forEach((c, i) => {
            c.resolveCollision()
            c.correctPosition()
            //if (iteration == 0) this.collisions.push(c)
            // It's ok to run it multiple times, because the amount of 
            // applied velocity is calculated each time differently 
            // based on the velocity towards each other

            c.recycle()
        })
    }

    getCollisionsBruteforce() {
        const collisions = []

        for (let i = 0; i < this.bodies.length; i++) {
            for (let j = i + 1; j < this.bodies.length; j++) {
                const body1 = this.bodies[i]
                const body2 = this.bodies[j]
                
                const bounds1 = body1.shape.bounds;
                const bounds2 = body2.shape.bounds;

                // Use > , not >= (this means that touching is a collision since min1 == max2)
                
                if (bounds1.min.x > bounds2.max.x) continue;
                if (bounds2.min.x > bounds1.max.x) continue;

                if (bounds1.min.y > bounds2.max.y) continue;
                if (bounds2.min.y > bounds1.max.y) continue;
                
                //console.log('collision', body1.shape?.type || 'none', body2.shape?.type || 'none')

                const collision = CollisionDetection.checkCollisions(body1.shape, body2.shape)

                if (!collision) continue;

                //this.collisions.push(collision)

                collision.setBodies(body1, body2)

                collisions.push(collision)

                //console.log(collision.type)
            }
        }

        return collisions;
    }

    // custom spatial grid - using one hash set to avoid duplicate resolutions
    collisionKeys = new Set()

    getCollisionsSpatialGrid() {
        const collisions = []
        this.collisionKeys.clear()

        for (const cell of this.grid.cells) {
            if (cell.length < 2) continue;

            for (let i = 0; i < cell.length; i++) {
                for (let j = i + 1; j < cell.length; j++) {
                    const body1 = cell[i];
                    const body2 = cell[j];

                    const hash = `${Math.min(body1.id, body2.id)}_${Math.max(body1.id, body2.id)}`

                    if (this.collisionKeys.has(hash)) continue;

                    this.collisionKeys.add(hash)

                    const bounds1 = body1.shape.bounds;
                    const bounds2 = body2.shape.bounds;

                    // Use > , not >= (this means that touching is a collision since min1 == max2)
                    
                    if (bounds1.min.x > bounds2.max.x) continue;
                    if (bounds2.min.x > bounds1.max.x) continue;

                    if (bounds1.min.y > bounds2.max.y) continue;
                    if (bounds2.min.y > bounds1.max.y) continue;

                    const collision = CollisionDetection.checkCollisions(body1.shape, body2.shape)

                    if (!collision) continue;

                    //this.collisions.push(collision)

                    collision.setBodies(body1, body2)

                    collisions.push(collision)
                }
            }
        }

        return collisions;
    }

    getCollisionsSpatialGridNeighbours() {
        const collisions = []
        this.collisionKeys.clear()

        for (const body1 of this.bodies) {
            const neighbours = this.grid.getNeighbourBodies(body1)

            for (const body2 of neighbours) {
                const bounds1 = body1.shape.bounds;
                const bounds2 = body2.shape.bounds;

                // Use > , not >= (this means that touching is a collision since min1 == max2)
                
                if (bounds1.min.x > bounds2.max.x) continue;
                if (bounds2.min.x > bounds1.max.x) continue;

                if (bounds1.min.y > bounds2.max.y) continue;
                if (bounds2.min.y > bounds1.max.y) continue;

                    const min = Math.min(body1.id, body2.id)
                    const max = Math.max(body1.id, body2.id)

                    const hash = this.grid.cellToHash(min, max)

                    if (this.collisionKeys.has(hash)) continue;

                    this.collisionKeys.add(hash)

                const collision = CollisionDetection.checkCollisions(body1.shape, body2.shape)

                if (!collision) continue;

                    //this.collisions.push(collision)


                    collision.setBodies(body1, body2)

                    collisions.push(collision)
            }
        }

        return collisions;
    }

    checked = new Map()

    //better approach - using a map with an id corresponding to a set of other ids
    getCollisionsOptimised() {
        const collisions = []
        // build grid: this.grid is Map<x, Map<y, []>>
        //this.grid.clear(); // or reuse by clearing inner arrays

        for (let [x, col] of this.grid) {
            col.clear()
        }

        // Sort bodies into cells (add them to all cells they intersect)
        for (const body of this.bodies) {
            const b = body.shape.bounds;
            
            const leftMostCell = Math.floor(b.min.x / this.cellSize)
            const rightMostCell = Math.floor(b.max.x / this.cellSize)
            
            for (let x = leftMostCell; x <= rightMostCell; x++) {
                let col = this.grid.get(x);
                
                if (!col) { 
                    col = new Map(); 
                    this.grid.set(x, col); 
                }

                const topMostCell = Math.floor(b.min.y / this.cellSize);
                const bottomMostCell = Math.floor(b.max.y / this.cellSize)

                for (let y = topMostCell; y <= bottomMostCell; y++) {
                    let cell = col.get(y);
                    if (!cell) { 
                        cell = []; 
                        col.set(y, cell); 
                    }
                    cell.push(body);
                }
            }
        }


        //if (this.keys.v) console.log('grid', this.grid)

        for (const value of this.checked.values()) {
            value.clear()
        }

        for (const [columnIndex, col] of this.grid) {
            for (const [rowIndex, bodies] of col) {
                if (bodies.length < 2) continue;

                for (let i = 0; i < bodies.length; i++) {
                    for (let j = i + 1; j < bodies.length; j++) {
                        const b1 = bodies[i];
                        const b2 = bodies[j];

                        const A = Math.min(b1.id, b2.id)
                        const B = Math.max(b1.id, b2.id)

                        let s = this.checked.get(A)

                        if (!s) {
                            s = new Set()
                            this.checked.set(A, s)
                        }

                        if (s.has(B)) continue;
                        s.add(B)

                        const manifold = CollisionDetection.checkCollisions(b1.shape, b2.shape);
                        if (manifold) {
                            manifold.setBodies(b1, b2);
                            collisions.push(manifold);
                        }
                    }
                }
            }
        }
        return collisions
    }

    handleInput() {
        const wasdBody = this.bodies.at(-1)
        const ijklBody = this.bodies.at(-2)
        if (this.keys.w) wasdBody.addVelocity(up)
        if (this.keys.s) wasdBody.addVelocity(down)
        if (this.keys.a) wasdBody.addVelocity(left)
        if (this.keys.d) wasdBody.addVelocity(right)
        if (this.keys.e) wasdBody.addRotVelocity(0.3)
        if (this.keys.q) wasdBody.addRotVelocity(-0.3)
            
        if (this.keys.i) ijklBody.addVelocity(up)
        if (this.keys.k) ijklBody.addVelocity(down)
        if (this.keys.j) ijklBody.addVelocity(left)
        if (this.keys.l) ijklBody.addVelocity(right)

        if (this.selectedBody) {
            this.selectedPos = this.selectedBody.shape.getAnchor(this.selectedAnchorId)
            const dir = this.mouse.position.subtract(this.selectedPos);
            dir.mult2(2)
            this.selectedBody.addVelocityAtPoint(this.selectedPos, dir)
        }
    }

    selectMouseBody() {
        for (const body of this.bodies) {
            if (body.static) continue;

            const isSelected = body.shape.contains(this.mouse.position)

            if (!isSelected) continue;

            this.selectedBody = body;

            const localAnchorPos = this.mouse.position.subtract(body.shape.centroid)

            this.selectedAnchorId = body.shape.createAnchor(localAnchorPos)

            this.selectedPosInitial = body.shape.getAnchor(this.selectedAnchorId)

            body.shape.fillColour = 'rgba(100, 149, 237, 0.5)'

            return;
        }
    }

    unselectMouseBody() {
        if (!this.selectedBody) return;
        const shape = this.selectedBody.shape
        shape.removeAnchor(this.selectedAnchorId)
        shape.fillColour = shape.defaultFillColour
        this.selectedAnchorId = undefined;
        this.selectedBody = undefined;
    }

    render(ctx) {
        /*
        ctx.beginPath()
        ctx.moveTo(this.bodies[4].shape.centroid.x, this.bodies[4].shape.centroid.y)

        for (let i = 5; i < this.bodies.length; i++) {
            ctx.lineTo(this.bodies[i].shape.centroid.x, this.bodies[i].shape.centroid.y)
        }
        ctx.lineTo(this.bodies[4].shape.centroid.x, this.bodies[4].shape.centroid.y)

        ctx.fillStyle = 'lime'
        ctx.fill()
        */

        this.bodies.forEach(body => {
            body.render(ctx)
        })
        
        /* OLD CODE
        if (!this.mouse.hidden) DrawUtils.drawArrow(ctx, O, this.mouse.position)
        */
        if (this.collisions.length > 0) this.collisions.forEach(c => c.render(ctx))

        if (this.selectedBody) {
            DrawUtils.drawLine(ctx, this.selectedPos, this.mouse.position)
        }
        if (this.grid instanceof SpatialGrid) this.grid.render(ctx)
        //DrawUtils.drawPoint(ctx, this.mouse.position, 5, 'red')

        //this.renderGridMap(ctx)

        for (const joint of this.joints) {
            joint.render(ctx)
        }

        return;
        

        this.bodies.forEach(b => b.shape.fillColour = Rectangle.fillColour)

        const body = this.bodies.at(-1)
        body.shape.fillColour = 'orange'

        const neighbours = this.grid.getNeighbourBodies(body)

        neighbours.forEach(b => b.shape.fillColour = 'cyan')
    }

    renderGridMap(ctx) {
        const margin = 2
        ctx.font = `${this.cellSize / 2}px Arial`
        ctx.fillStyle = 'black'

        for (let [colIndex, col] of this.grid) {
            for (let [rowIndex, bodies] of col) {
                const x = colIndex * this.cellSize + margin
                const y = rowIndex * this.cellSize + margin

                const width = this.cellSize - 2 * margin

                ctx.globalAlpha = 0.3
                ctx.fillRect(x, y, width, width)

                ctx.globalAlpha = 0.5
                ctx.fillText(colIndex + ',' + rowIndex, x + width / 2, y + width / 2)
                
            }
        }
        ctx.globalAlpha = 1
    }

    _add(body) {
        body.id = this.nextId
        this.nextId++
        body.gravForce = this.gravity.multiplyScalar(body.mass)
        this.bodies.push(body)
    }

    addBody(...bodies) {
        if (bodies.length == 0) return;
        for (const body of bodies) {
            if (body.type == 'rigid') {
                this._add(body)
                continue;
            }

            if (body.type == 'soft') {
                for (const p of body.rigidParticles) {
                    this._add(p)
                }

                this.addJoint(...body.springs)
            }
        }

        if (bodies.length < this.bodies.length) console.log(bodies.length + ' bodies added! There are now', (this.bodies.length - 4) + ' total bodies in simulation.')

        if (this.grid instanceof SpatialGrid) this.grid.addBody(...bodies)
    }

    addJoint(...joints) {
        if (joints.length == 0) return;
        this.joints.push(...joints)
    }

    createBounds(mat) {
        const centreX = window.innerWidth / 2
        const centreY = window.innerHeight / 2

        const rectThickness = 100
        const rectOffset = rectThickness / 2

        // Make the top and bottom cover the whole screen width so bodies can't glitch out easily at corners

        const top = new Rigidbody(
            new Rectangle(
                new Vector(centreX, -rectOffset + this.padding),
                window.innerWidth,
                rectThickness
            ),
            0,
            mat
        )

        top.static = true
        top.isBounds = true

        const bottom = new Rigidbody(
            new Rectangle(
                new Vector(centreX, this.height + this.padding + rectOffset),
                window.innerWidth,
                rectThickness
            ),
            0,
            mat
        )

        bottom.static = true
        bottom.isBounds = true

        const left = new Rigidbody(
            new Rectangle(
                new Vector(-rectOffset + this.padding, centreY),
                rectThickness,
                this.height
            ),
            0,
            mat,
            0
        )

        left.static = true
        left.isBounds = true

        const right = new Rigidbody(
            new Rectangle(
                new Vector(this.width + rectOffset + this.padding, centreY),
                rectThickness,
                this.height
            ),
            0,
            mat
        )

        right.static = true
        right.isBounds = true

        top.shape.normalsHidden = true
        bottom.shape.normalsHidden = true
        left.shape.normalsHidden = true
        right.shape.normalsHidden = true

        this.addBody(top, bottom, left, right)
    }

    onKeyDown(e) {
        this.keys[e.key.toLowerCase()] = true
    }

    onKeyUp(e) {
        this.keys[e.key.toLowerCase()] = false
    }

    onMouseDown(e) {
        this.mouse.down[e.button] = true
        if (e.button == 0) {
            this.selectMouseBody()
        }
    }

    onMouseUp(e) {
        this.mouse.down[e.button] = false
        if (e.button == 0) {
            this.unselectMouseBody()
        }
    }

    onMouseMove(e) {
        this.mouse.position.copy(e)
    }

    start() {
        this.playing = true;
    }

    stop() {
        this.playing = false;
    }
}