function drawPoint(ctx, p, radius, colour = 'black') {
    ctx.beginPath()
    ctx.arc(p.x, p.y, radius, 0, 2 * Math.PI)
    ctx.fillStyle = colour
    ctx.fill()
}

function strokePoint(ctx, p, radius, colour = 'black') {
    ctx.beginPath()
    ctx.arc(p.x, p.y, radius, 0, 2 * Math.PI)
    ctx.strokeStyle = colour
    ctx.stroke()
}

function drawLine(ctx, p1, p2, {colour = 'black', dash = undefined} = {}) {
    ctx.beginPath()
    ctx.moveTo(p1.x, p1.y)
    ctx.lineTo(p2.x, p2.y)
    ctx.strokeStyle = colour
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    if (dash && dash.length == 2) ctx.setLineDash(dash)
    ctx.stroke()
    ctx.setLineDash([0,0])
}

function drawArrow(ctx, p1, p2, {arrowHeadLength = 20, colour = 'black', dash = undefined} = {}) {
    const vector = p2.subtract(p1) //p1 -> p2 vector (AB = OB - OA)
    const unit = vector.unitVector()
    const norm = vector.normalUnit().multiplyScalar(arrowHeadLength / 2)

    const onLine = p1.add(vector.subtract(unit.multiplyScalar(arrowHeadLength))) 
    //^^ from p1, go to a p2, but go back (arrowHeadLength)px in the same direction
    const head1 = onLine.add(norm)
    const head2 = onLine.subtract(norm)

    drawLine(ctx, p1, p2, {colour, dash})
    ctx.beginPath()
    ctx.moveTo(p2.x, p2.y)
    ctx.lineTo(head1.x, head1.y)
    ctx.lineTo(head2.x, head2.y)
    ctx.lineTo(p2.x, p2.y)
    ctx.fillStyle = colour
    ctx.fill()
    ctx.strokeStyle = colour
    ctx.lineWidth = 3
    ctx.stroke()
}

function drawText(ctx, text, position, size = 14, colour = 'black') {
    ctx.font = `${size}px Arial`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = colour
    ctx.fillText(text, position.x, position.y)
}

export {drawPoint, drawLine, drawArrow, strokePoint, drawText}