import { Vector } from "../vector.js";

export function rotateAroundPoint(toBeRotated, centre, angle) {
    let v = new Vector()

    const dir = toBeRotated.subtract(centre) // I think this should be a new vector?

    v.x = dir.x * Math.cos(angle) - dir.y * Math.sin(angle)
    v.y = dir.x * Math.sin(angle) + dir.y * Math.cos(angle)
    
    return v.add(centre);
}