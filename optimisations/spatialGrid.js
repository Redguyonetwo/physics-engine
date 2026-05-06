export class SpatialGrid {
    constructor(cellSize) {
        this.cellSize = cellSize
        this.cells = []
        this.bodies = []
        this.bodiesInCells = {}
    }

    initialise(width, height, bodies) {
        this.width = width;
        this.height = height;
        console.log('allg', bodies)

        this.columns = Math.ceil(width / this.cellSize)
        this.rows = Math.ceil(height / this.cellSize)

        console.log(this.rows, 'rows', this.columns, 'columns')

        for (let i = 0; i < this.rows * this.columns; i++) {
            this.cells[i] = []
        }

        console.log('grid init', bodies.length, 'bodies')
        
        this.addBody(...bodies)
    }

    refresh() {
        this.clear()
        this.mapBodies()
    }

    mapBodies() {
        const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
        for (let body of this.bodies) {
            const bounds = body.shape.bounds;

            const left = bounds.min.x;
            const top = bounds.min.y;
            const right = bounds.max.x;
            const bottom = bounds.max.y;

            const leftCellIdx = clamp(Math.floor(left / this.cellSize), 0, this.columns - 1)
            const rightCellIdx = clamp(Math.floor(right / this.cellSize), 0, this.columns - 1)
            const topCellIdx = clamp(Math.floor(top / this.cellSize), 0, this.rows - 1)
            const bottomCellIdx = clamp(Math.floor(bottom / this.cellSize), 0, this.rows - 1)

            for (let col = leftCellIdx; col <= rightCellIdx; col++) {
                for (let row = topCellIdx; row <= bottomCellIdx; row++) {
                    const cellIdx = (row * this.columns) + col;

                    this.cells[cellIdx].push(body)

                    this.bodiesInCells[body.id].push(cellIdx)
                }
            }
        }
    }

    addBody(...bodies) {
        if (bodies.length == 0) return;

        //console.log('grid body', bodies[0].shape.type)
        this.bodies.push(...bodies)

        for (let b of bodies) {
            this.bodiesInCells[b.id] = []
        }

        //console.log(this.bodies.map(b => b.id).join(','))

        //console.log(this.bodies.length, Object.values(this.bodiesInCells).length)
    } 

    clear() {
        for (let i in this.cells) {
            this.cells[i].length = 0
        }

        for (let bodyId of Object.keys(this.bodiesInCells)) {
            //console.log(bodyId)
            this.bodiesInCells[bodyId].length = 0
        }
    }

    result = []

    getNeighbourBodies(body) {
        // more concise, less efficient (must create a new array with map, filter, flat each)
        //return this.bodiesInCells[body.id].map(i => this.cells[i].filter(b => b.id != body.id)).flat(1)
        this.result.length = 0

        const cellIndexes = this.bodiesInCells[body.id]

        for (let index of cellIndexes) {
            const cell = this.cells[index]

            if (cell.length < 2) continue;

            for (const otherBody of cell) {
                if (otherBody.id == body.id) continue;

                this.result.push(otherBody)
            }
        }

        return this.result;
    }

    render(ctx) {
        ctx.globalAlpha = 0.3
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.columns; col++) {
                const index = (row * this.columns) + col;
                const cell = this.cells[index]

                if (cell.length == 0) continue;

                const x = col * this.cellSize
                const y = row * this.cellSize

                ctx.beginPath()
                ctx.rect(x + 2, y + 2, this.cellSize - 4, this.cellSize - 4)
                ctx.fillStyle = 'black'//cell.length > 1 ? 'red' : cell.length > 0 ? 'blue' : 'black'
                ctx.fill()
                
                ctx.fillStyle = 'white'
                ctx.textAlign = 'center'
                ctx.textBaseline = 'middle'
                ctx.font = '15px Arial'
                ctx.fillText(index, x + this.cellSize / 2, y + this.cellSize / 2)
            }
        }
        ctx.globalAlpha = 1
    }
}