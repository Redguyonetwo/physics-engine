import { SpatialGrid } from "./spatialGrid.js";

export class HashGrid extends SpatialGrid {
    constructor(cellSize) {
        super(cellSize);

        this.hashMap = new Map();
    }

    hashMapSize = 10_000; // maximum number of bodies in sim

    // need big primes
    prime1 = 125311;

    prime2 = 588667;

    initialise(width, height, bodies) {
        this.width = width;
        this.height = height;
        this.bodies = [];
        this.addBody(...bodies)
    }

    clear() {
        super.clear()
        this.hashMap.clear()
    }

    refresh() {
        this.clear()
        this.mapBodies()
    }

    cellToHash(x, y) {
        return (x * this.prime1 ^ y * this.prime2) //% this.hashMapSize;
    }

    mapBodies() {
        const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
        for (let body of this.bodies) {
            const bounds = body.shape.bounds;

            const left = bounds.min.x;
            const top = bounds.min.y;
            const right = bounds.max.x;
            const bottom = bounds.max.y;

            const leftCellIdx = Math.floor(left / this.cellSize) 
            const rightCellIdx = Math.floor(right / this.cellSize) 
            const topCellIdx = Math.floor(top / this.cellSize) - 1
            const bottomCellIdx = Math.floor(bottom / this.cellSize) 

            //if (body.id == 20) console.log(leftCellIdx, rightCellIdx, topCellIdx, bottomCellIdx)

            for (let col = leftCellIdx; col <= rightCellIdx; col++) {
                for (let row = topCellIdx; row <= bottomCellIdx; row++) {
                    const hash = this.cellToHash(col, row)
                    let entries = this.hashMap.get(hash)

                    if (entries == undefined) {
                        entries = [body]
                        this.hashMap.set(hash, entries)
                    }
                    else {
                        entries.push(body)
                    }
                    this.bodiesInCells[body.id].push(hash)
                }
            }
        }
    }

    result = []

    getNeighbourBodies(body) {
        // more concise, less efficient (must create a new array with map, filter, flat each)
        //return this.bodiesInCells[body.id].map(i => this.cells[i].filter(b => b.id != body.id)).flat(1)
        this.result.length = 0

        const cellHashes = this.bodiesInCells[body.id]

        for (let hash of cellHashes) {
            const cell = this.hashMap.get(hash)

            if (cell.length < 2) continue;

            for (const otherBody of cell) {
                if (otherBody.id == body.id) continue;

                this.result.push(otherBody)
            }
        }

        return this.result;
    }

    render(ctx) {
        return;
        this.bodies.forEach(b => b.shape.fillColour = b.shape.defaultFillColour)
        const body = this.bodies[127]
        body.shape.fillColour = 'orange'
        const hashes = this.bodiesInCells[body.id]

        for (const hash of hashes) {
            const cell = this.hashMap.get(hash)

            for (const otherBody of cell) {
                if (otherBody.id != body.id) {
                    otherBody.shape.fillColour = 'green'
                }
            }
        }
    }
}