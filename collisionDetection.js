import { CollisionManifold } from "./collisionManifold.js";
import { drawPoint } from "./utils/drawUtils.js";
import { Vector } from "./vector.js";

// In collisionDetection.js

export function checkCollisions(shape1, shape2) {
    switch (shape1.type) {
        case 'Polygon':
            switch (shape2.type) {
                case 'Polygon':
                    const result = polygonToPolygon(shape1, shape2)
                    if (result) result.type = 'poly-poly'
                    return result;
                case 'Circle':
                    // shape1=Poly, shape2=Circle. 
                    // circleToPolygon returns Poly->Circle. (A->B). Correct.
                    const result2 = circleToPolygon2(shape2, shape1)
                    if (result2) result2.type = 'circle-poly'
                    return result2;
            }
            break;

        case 'Circle':
            switch (shape2.type) {
                case 'Polygon':
                    // shape1=Circle, shape2=Poly. 
                    // circleToPolygon returns Poly->Circle (B->A). 
                    // We need A->B. WE MUST FLIP THE NORMAL.
                    const manifold = circleToPolygon2(shape1, shape2)
                    
                    if (manifold) {
                        manifold.normal.mult2(-1)
                        manifold.type = 'circle-poly2'
                    }
                    return manifold
                    
                case 'Circle':
                    const result = circleToCircle(shape1, shape2)
                    if (result) result.type = 'circle-circle'
                    return result
            }
            break;
    }
}

function cloneVectorArray(arr) {
  return arr.map(a => a.clone ? a.clone() : new Vector(a.x, a.y));
}

export function circleToCircle(c1, c2) {
    const centroid1 = c1.centroid;
    const centroid2 = c2.centroid;

    const rad1 = c1.radius;
    const rad2 = c2.radius;

    // Vector from C1 to C2
    const dir = centroid2.subtract(centroid1)
    const sum = rad1 + rad2
    const distSq = dir.magSquared()

    // Check squared distance to avoid sqrt if not needed
    if (distSq < sum * sum) { 
        //const distance = Math.sqrt(distSq)
        
        let unit, penetrationPoint, distance;

        // SINGULARITY CHECK:
        // If circles are on the exact same position (distance ~ 0), 
        // we cannot normalize the vector. We must pick a random direction.
        if (distSq === 0) {
            distance = 0
            unit = new Vector(1, 0) // Arbitrary direction (e.g., Right)
            penetrationPoint = centroid1
        } else {
            distance = Math.sqrt(distSq)
            unit = dir.mult2(1 / distance) // Faster normalization
            penetrationPoint = centroid1.add(unit.multiplyScalar(rad1))
        }

        // FIX: Depth must be POSITIVE (Sum - Distance)
        const amtOverlapping = sum - distance 

        return CollisionManifold.get(amtOverlapping, unit, penetrationPoint)
    }

    return undefined;
}

function projectPolygonOntoAxis(polygon, axis) {
    // axis assumed to be a vector (not necessarily unit)
    let min = Infinity, max = -Infinity;
    for (let v of polygon.vertices) {
        const proj = v.dot(axis);
        if (proj < min) min = proj;
        if (proj > max) max = proj;
    }
    return { min, max };
}

function intervalDistance(minA, maxA, minB, maxB) {
    // positive if overlap exists, negative or zero if separated
    return Math.min(maxA, maxB) - Math.max(minA, minB);
}

export function polygonToPolygon(p1, p2) {
    let minOverlap = Infinity;
    let axisIndex = null;
    let axisOwner = null; // Will store 1 for p1, 2 for p2

    // 1. Check normals of Polygon 1
    for (let i in p1.normals) {
        const proj1 = projectPolygonOntoAxis(p1, p1.normals[i]);
        const proj2 = projectPolygonOntoAxis(p2, p1.normals[i]);

        const overlap = Math.min(proj1.max, proj2.max) - Math.max(proj1.min, proj2.min)//intervalDistance(proj1.min, proj1.max, proj2.min, proj2.max);

        if (overlap <= 0) return undefined; // No collision

        if (overlap < minOverlap) {
            minOverlap = overlap;
            axisIndex = i; // Avoid using original reference to polygon normal
            axisOwner = 1; // The collision "surface" is on P1
        }
    }

    // 2. Check normals of Polygon 2
    for (let i in p2.normals) {
        const proj1 = projectPolygonOntoAxis(p1, p2.normals[i]);
        const proj2 = projectPolygonOntoAxis(p2, p2.normals[i]);

        const overlap = Math.min(proj1.max, proj2.max) - Math.max(proj1.min, proj2.min);

        if (overlap <= 0) return undefined; // No collision

        if (overlap < minOverlap) {
            minOverlap = overlap;
            axisIndex = i;
            axisOwner = 2; // The collision "surface" is on P2
        }
    }

    let smallestAxis = axisOwner == 1 ? p1.normals[axisIndex].clone() : p2.normals[axisIndex].clone()

    // 3. Ensure Normal points from P1 -> P2
    const centerToCenter = p2.centroid.subtract(p1.centroid);
    if (centerToCenter.dot(smallestAxis) < 0) {
        smallestAxis.mult2(-1);
    }

    // 4. Find the Penetration Point (The "Incident Vertex")
    // If the axis came from P1 (axisOwner=1), the "flat" surface is on P1.
    // Therefore, the "pointy" part penetrating it is on P2.
    
    let penetrationPoint;

    if (axisOwner === 1) {
        // Surface on P1. We want the deepest vertex on P2.
        // Since Normal points P1->P2, the vertex on P2 closest to P1 
        // is the one furthest in the NEGATIVE Normal direction.

        // const support = findSupportPoint(p2, smallestAxis.multiplyScalar(-1));
        // penetrationPoint = support.vertex;

        //Using an average instead of the closest vertice
        penetrationPoint = averageDeepVertices(p2, smallestAxis)
    } 
    else {
        // Surface on P2. We want the deepest vertex on P1.
        // Since Normal points P1->P2, the vertex on P1 closest to P2 
        // is the one furthest in the POSITIVE Normal direction.

        // const support = findSupportPoint(p1, smallestAxis);
        // penetrationPoint = support.vertex;

        penetrationPoint = averageDeepVertices(p1, smallestAxis.multiplyScalar(-1))
    }

    return CollisionManifold.get(minOverlap, smallestAxis, penetrationPoint);
}

function findClosestVertex(polygon, px, py) {
  let best = polygon.vertices[0];
  let bestDist = Infinity;
  for (let i = 0; i < polygon.vertices.length; i++) {
    const v = polygon.vertices[i];
    const dx = v.x - px;
    const dy = v.y - py;
    const d2 = dx*dx + dy*dy;
    if (d2 < bestDist) {
      bestDist = d2;
      best = v;
    }
  }
  return best;
}

function averageDeepVertices(polygon, axis, findMin = true) {
  let bestProj = findMin ? Infinity : -Infinity;
  let verts = [];
  for (const v of polygon.vertices) {
    const p = v.dot(axis);
    if (Math.abs(p - bestProj) < 1e-6) verts.push(v);
    else if ((findMin && p < bestProj) || (!findMin && p > bestProj)) {
      bestProj = p;
      verts = [v];
    }
  }
  if (verts.length == 1) return verts[0]
  let sx = 0, sy = 0;
  for (const v of verts) { sx += v.x; sy += v.y; }
  return new Vector(sx / verts.length, sy / verts.length);
}

function findSupportPoint(polygon, axis) {
    // return vertex with maximum projection onto axis (furthest in axis direction)
    let best = null;
    let bestProj = -Infinity;
    for (let v of polygon.vertices) {
        const proj = v.dot(axis);
        if (proj > bestProj) {
            bestProj = proj;
            best = v;
        }
    }
    return best ? { vertex: best, projection: bestProj } : null;
}

function projectCircleOntoAxis(circleCenter, radius, axis) {
    const c = circleCenter.dot(axis);
    return { min: c - radius, max: c + radius, centerProj: c };
}

export function circleToPolygon(circle, polygon) {
    const center = circle.centroid;
    const radius = circle.radius;

    // collect candidate axes: polygon face normals + vertex axis
    // copy array to avoid mutating it
    const axes = cloneVectorArray(polygon.normals)
    const closestVertex = findClosestVertex(polygon, center);
    // vertex axis: center - vertex (handle degenerate zero vector)
    let vertexAxis = center.subtract(closestVertex);
    if (vertexAxis.magSquared() < 1e-12) {
        // circle center exactly at vertex (rare): choose axis from polygon centroid
        vertexAxis = center.subtract(polygon.centroid);
        if (vertexAxis.magSquared() < 1e-12) {
            // worst case: fallback to first polygon normal
            vertexAxis = axes[0].clone ? axes[0].clone() : axes[0];
        }
    }
    axes.push(vertexAxis);

    let minOverlap = Infinity;
    let bestAxis = null;

    for (const axis of axes) {
        // axis is unit
        const projPoly = projectPolygonOntoAxis(polygon, axis);
        const projCircle = projectCircleOntoAxis(center, radius, axis);

        const overlap = Math.min(projPoly.max, projCircle.max) - Math.max(projPoly.min, projCircle.min)//intervalDistance(projPoly.min, projPoly.max, projCircle.min, projCircle.max);

        if (overlap <= 0) {
            // separated (or just touching) -> no collision
            return undefined;
        }

        if (overlap < minOverlap) {
            minOverlap = overlap;
            bestAxis = axis;
        }
    }

    // Ensure normal points from polygon -> circle
    const dir = center.subtract(polygon.centroid);
    if (dir.dot(bestAxis) < 0) {
        bestAxis.mult2(-1);
    }

    // penetration point: point on circle boundary closest to polygon along normal
    const penetrationPoint = center.subtract(bestAxis.multiplyScalar(radius));

    // return manifold with positive depth and normal pointing polygon -> circle
    return CollisionManifold.get(minOverlap, bestAxis, penetrationPoint);
}

function closestPointOnSegment(ax, ay, bx, by, px, py) {
  const abx = bx - ax, aby = by - ay;
  const t = ((px - ax) * abx + (py - ay) * aby) / (abx*abx + aby*aby);
  const tc = Math.max(0, Math.min(1, t));
  return { x: ax + abx * tc, y: ay + aby * tc, t: tc };
}

export function circleToPolygon2(circle, polygon) {
  const cx = circle.centroid.x, cy = circle.centroid.y;
  const r = circle.radius;

  // find closest point on polygon (iterate edges)
  let bestDist2 = Infinity;
  let bestPoint = null;
  let bestNormal = null;

  const verts = polygon.vertices;
  for (let i = 0; i < verts.length; i++) {
    const a = verts[i];
    const b = verts[(i+1) % verts.length];

    const cp = closestPointOnSegment(a.x, a.y, b.x, b.y, cx, cy);
    const dx = cx - cp.x, dy = cy - cp.y;
    const d2 = dx*dx + dy*dy;

    if (d2 < bestDist2) {
      bestDist2 = d2;
      bestPoint = { x: cp.x, y: cp.y, t: cp.t, edgeA: a, edgeB: b };
      // edge normal (outward): perpendicular of (b-a) — needs to point from poly->outside
      const ex = b.x - a.x, ey = b.y - a.y;
      let nx = -ey, ny = ex; // perpendicular
      // ensure normal points from polygon centroid -> external (so points polygon->point)
      const dirx = cx - polygon.centroid.x, diry = cy - polygon.centroid.y;
      if ((dirx * nx + diry * ny) < 0) { nx = -nx; ny = -ny; }
      // normalize
      const invLen = 1 / Math.sqrt(nx*nx + ny*ny || 1);
      bestNormal = { x: nx * invLen, y: ny * invLen };
    }
  }

  if (!bestPoint) return undefined;

  const dist = Math.sqrt(bestDist2);
  const penetration = r - dist;
  if (penetration <= 0) return undefined; // separated

  // penetration point on circle boundary (point on polygon side closest to circle) 
  const penPoint = {
    x: cx - bestNormal.x * r,
    y: cy - bestNormal.y * r
  };

  // convert to Vector instances expected by CollisionManifold
  const normalVec = new Vector(bestNormal.x, bestNormal.y);
  const penVec = new Vector(penPoint.x, penPoint.y);

  return CollisionManifold.get(penetration, normalVec, penVec);
}