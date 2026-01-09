// Web Worker for wall thickness calculation
// This runs in a separate thread to avoid blocking the UI

interface WorkerMessage {
  positions: Float32Array
  normals: Float32Array
  indices?: Uint32Array
}

interface WorkerResult {
  type: 'progress' | 'complete'
  progress?: number
  thickness?: Float32Array
}

// Simple ray-triangle intersection (Möller–Trumbore algorithm)
function rayTriangleIntersect(
  rayOrigin: [number, number, number],
  rayDir: [number, number, number],
  v0: [number, number, number],
  v1: [number, number, number],
  v2: [number, number, number]
): number | null {
  const EPSILON = 0.0000001

  const edge1: [number, number, number] = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]]
  const edge2: [number, number, number] = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]]

  // Cross product of rayDir and edge2
  const h: [number, number, number] = [
    rayDir[1] * edge2[2] - rayDir[2] * edge2[1],
    rayDir[2] * edge2[0] - rayDir[0] * edge2[2],
    rayDir[0] * edge2[1] - rayDir[1] * edge2[0]
  ]

  const a = edge1[0] * h[0] + edge1[1] * h[1] + edge1[2] * h[2]

  if (a > -EPSILON && a < EPSILON) return null

  const f = 1.0 / a
  const s: [number, number, number] = [
    rayOrigin[0] - v0[0],
    rayOrigin[1] - v0[1],
    rayOrigin[2] - v0[2]
  ]

  const u = f * (s[0] * h[0] + s[1] * h[1] + s[2] * h[2])
  if (u < 0.0 || u > 1.0) return null

  const q: [number, number, number] = [
    s[1] * edge1[2] - s[2] * edge1[1],
    s[2] * edge1[0] - s[0] * edge1[2],
    s[0] * edge1[1] - s[1] * edge1[0]
  ]

  const v = f * (rayDir[0] * q[0] + rayDir[1] * q[1] + rayDir[2] * q[2])
  if (v < 0.0 || u + v > 1.0) return null

  const t = f * (edge2[0] * q[0] + edge2[1] * q[1] + edge2[2] * q[2])

  if (t > EPSILON) return t
  return null
}

// Build simple spatial grid for faster lookups
function buildSpatialGrid(
  positions: Float32Array,
  triangleCount: number,
  cellSize: number
): Map<string, number[]> {
  const grid = new Map<string, number[]>()

  for (let i = 0; i < triangleCount; i++) {
    const baseIdx = i * 9

    // Get triangle bounding box
    const minX = Math.min(positions[baseIdx], positions[baseIdx + 3], positions[baseIdx + 6])
    const maxX = Math.max(positions[baseIdx], positions[baseIdx + 3], positions[baseIdx + 6])
    const minY = Math.min(positions[baseIdx + 1], positions[baseIdx + 4], positions[baseIdx + 7])
    const maxY = Math.max(positions[baseIdx + 1], positions[baseIdx + 4], positions[baseIdx + 7])
    const minZ = Math.min(positions[baseIdx + 2], positions[baseIdx + 5], positions[baseIdx + 8])
    const maxZ = Math.max(positions[baseIdx + 2], positions[baseIdx + 5], positions[baseIdx + 8])

    // Add triangle to all cells it overlaps
    const cellMinX = Math.floor(minX / cellSize)
    const cellMaxX = Math.floor(maxX / cellSize)
    const cellMinY = Math.floor(minY / cellSize)
    const cellMaxY = Math.floor(maxY / cellSize)
    const cellMinZ = Math.floor(minZ / cellSize)
    const cellMaxZ = Math.floor(maxZ / cellSize)

    for (let cx = cellMinX; cx <= cellMaxX; cx++) {
      for (let cy = cellMinY; cy <= cellMaxY; cy++) {
        for (let cz = cellMinZ; cz <= cellMaxZ; cz++) {
          const key = `${cx},${cy},${cz}`
          if (!grid.has(key)) grid.set(key, [])
          grid.get(key)!.push(i)
        }
      }
    }
  }

  return grid
}

// Get candidate triangles for a ray
function getCandidateTriangles(
  grid: Map<string, number[]>,
  origin: [number, number, number],
  direction: [number, number, number],
  maxDist: number,
  cellSize: number
): Set<number> {
  const candidates = new Set<number>()

  // Sample points along the ray
  const steps = Math.ceil(maxDist / cellSize) + 1
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * maxDist
    const x = Math.floor((origin[0] + direction[0] * t) / cellSize)
    const y = Math.floor((origin[1] + direction[1] * t) / cellSize)
    const z = Math.floor((origin[2] + direction[2] * t) / cellSize)

    const key = `${x},${y},${z}`
    const triangles = grid.get(key)
    if (triangles) {
      triangles.forEach(t => candidates.add(t))
    }
  }

  return candidates
}

self.onmessage = function(e: MessageEvent<WorkerMessage>) {
  const { positions, normals } = e.data
  const vertexCount = positions.length / 3
  const triangleCount = vertexCount / 3
  const thickness = new Float32Array(vertexCount)

  const maxThickness = 50
  const offset = 0.05

  // Adaptive sampling based on mesh complexity
  const sampleRate = vertexCount > 100000 ? 20 : vertexCount > 50000 ? 10 : vertexCount > 10000 ? 5 : 1

  // Build spatial grid for acceleration
  const cellSize = 5.0
  const grid = buildSpatialGrid(positions, triangleCount, cellSize)

  let lastProgress = 0

  for (let i = 0; i < vertexCount; i += sampleRate) {
    const x = positions[i * 3]
    const y = positions[i * 3 + 1]
    const z = positions[i * 3 + 2]

    // Invert normal for inward ray
    const nx = -normals[i * 3]
    const ny = -normals[i * 3 + 1]
    const nz = -normals[i * 3 + 2]

    // Normalize
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz)
    const dnx = nx / len
    const dny = ny / len
    const dnz = nz / len

    // Ray origin offset from surface
    const ox = x + dnx * offset
    const oy = y + dny * offset
    const oz = z + dnz * offset

    let minDist = maxThickness

    // Get candidate triangles from spatial grid
    const candidates = getCandidateTriangles(
      grid,
      [ox, oy, oz],
      [dnx, dny, dnz],
      maxThickness,
      cellSize
    )

    // Test against candidate triangles
    for (const triIdx of candidates) {
      const baseIdx = triIdx * 9

      const v0: [number, number, number] = [
        positions[baseIdx],
        positions[baseIdx + 1],
        positions[baseIdx + 2]
      ]
      const v1: [number, number, number] = [
        positions[baseIdx + 3],
        positions[baseIdx + 4],
        positions[baseIdx + 5]
      ]
      const v2: [number, number, number] = [
        positions[baseIdx + 6],
        positions[baseIdx + 7],
        positions[baseIdx + 8]
      ]

      const dist = rayTriangleIntersect([ox, oy, oz], [dnx, dny, dnz], v0, v1, v2)
      if (dist !== null && dist < minDist && dist > offset) {
        minDist = dist
      }
    }

    // Store result and fill in sampled vertices
    thickness[i] = minDist
    for (let j = 1; j < sampleRate && i + j < vertexCount; j++) {
      thickness[i + j] = minDist
    }

    // Report progress every 5%
    const progress = i / vertexCount
    if (progress - lastProgress > 0.05) {
      lastProgress = progress
      self.postMessage({ type: 'progress', progress } as WorkerResult)
    }
  }

  self.postMessage({ type: 'complete', thickness } as WorkerResult)
}
