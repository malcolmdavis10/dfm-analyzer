import { useRef, useEffect, useMemo, Suspense, useState } from 'react'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
import { OrbitControls, Grid, Environment, Html } from '@react-three/drei'
import { STLLoader } from 'three-stdlib'
import * as THREE from 'three'
import { useStore, AnalysisIssue } from '../store/useStore'
import { ANALYSIS_COLORS } from '../shaders/heatmap'
import { getMaterialByName } from '../data/materials'

// Heatmap color scale - Red (bad) -> Yellow (warning) -> Green (good)
function getHeatmapColor(value: number, min: number, warning: number, max: number): THREE.Color {
  if (value < min) {
    return new THREE.Color(1, 0, 0) // Red - error
  } else if (value < warning) {
    const t = (value - min) / (warning - min)
    return new THREE.Color(1, t, 0) // Red to Yellow
  } else if (value < max) {
    const t = (value - warning) / (max - warning)
    return new THREE.Color(1 - t, 1, 0) // Yellow to Green
  } else {
    return new THREE.Color(0, 1, 0) // Green - good
  }
}

// Create inline Web Worker for FAST thickness estimation
function createFastThicknessWorker(): Worker {
  const workerCode = `
    self.onmessage = function(e) {
      const { positions, normals, sampleIndices, minThreshold } = e.data;
      const vertexCount = positions.length / 3;
      const results = new Float32Array(sampleIndices.length);

      // Statistics for debugging
      let belowMinCount = 0;
      let actualMinThickness = Infinity;

      // Find bounding box
      let minX = Infinity, minY = Infinity, minZ = Infinity;
      let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (let i = 0; i < positions.length; i += 3) {
        minX = Math.min(minX, positions[i]);
        minY = Math.min(minY, positions[i + 1]);
        minZ = Math.min(minZ, positions[i + 2]);
        maxX = Math.max(maxX, positions[i]);
        maxY = Math.max(maxY, positions[i + 1]);
        maxZ = Math.max(maxZ, positions[i + 2]);
      }

      const modelSize = Math.max(maxX - minX, maxY - minY, maxZ - minZ);

      // Adaptive cell size based on model size and minimum threshold
      // Smaller cells for better accuracy with thin features
      const cellSize = Math.max(0.5, Math.min(1.0, minThreshold * 2));
      const grid = new Map();

      for (let i = 0; i < vertexCount; i++) {
        const cx = Math.floor((positions[i * 3] - minX) / cellSize);
        const cy = Math.floor((positions[i * 3 + 1] - minY) / cellSize);
        const cz = Math.floor((positions[i * 3 + 2] - minZ) / cellSize);
        const key = cx + ',' + cy + ',' + cz;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(i);
      }

      self.postMessage({ type: 'progress', progress: 0.2 });
      self.postMessage({ type: 'log', message: 'Model size: ' + modelSize.toFixed(2) + 'mm, Cell size: ' + cellSize.toFixed(2) + 'mm' });

      const maxThickness = 10.0;

      // Adaptive search radius based on expected thickness range
      const searchRadius = Math.max(5, Math.ceil(5 / cellSize));

      // Process only sampled vertices
      for (let si = 0; si < sampleIndices.length; si++) {
        const i = sampleIndices[si];
        const x = positions[i * 3], y = positions[i * 3 + 1], z = positions[i * 3 + 2];
        const nx = normals[i * 3], ny = normals[i * 3 + 1], nz = normals[i * 3 + 2];

        // Normalize the normal
        const nLen = Math.sqrt(nx*nx + ny*ny + nz*nz);
        if (nLen < 0.001) {
          results[si] = maxThickness;
          continue;
        }
        const nnx = nx/nLen, nny = ny/nLen, nnz = nz/nLen;

        const cx = Math.floor((x - minX) / cellSize);
        const cy = Math.floor((y - minY) / cellSize);
        const cz = Math.floor((z - minZ) / cellSize);

        let minDist = maxThickness;
        let foundOpposing = false;

        // Search in adaptive area
        for (let dx = -searchRadius; dx <= searchRadius; dx++) {
          for (let dy = -searchRadius; dy <= searchRadius; dy++) {
            for (let dz = -searchRadius; dz <= searchRadius; dz++) {
              const key = (cx + dx) + ',' + (cy + dy) + ',' + (cz + dz);
              const neighbors = grid.get(key);
              if (!neighbors) continue;

              for (const j of neighbors) {
                if (i === j) continue;

                // Get neighbor normal
                const jnx = normals[j * 3], jny = normals[j * 3 + 1], jnz = normals[j * 3 + 2];
                const jnLen = Math.sqrt(jnx*jnx + jny*jny + jnz*jnz);
                if (jnLen < 0.001) continue;

                // Normalize neighbor normal
                const njnx = jnx/jnLen, njny = jny/jnLen, njnz = jnz/jnLen;

                // Check if normals are opposing (dot product < -0.2 for more tolerance)
                const dot = nnx * njnx + nny * njny + nnz * njnz;
                if (dot > -0.2) continue;

                // Calculate distance
                const jx = positions[j * 3], jy = positions[j * 3 + 1], jz = positions[j * 3 + 2];
                const dist = Math.sqrt((x-jx)*(x-jx) + (y-jy)*(y-jy) + (z-jz)*(z-jz));

                // Check that neighbor is roughly in the inward normal direction
                const toJx = jx - x, toJy = jy - y, toJz = jz - z;
                const toJLen = Math.sqrt(toJx*toJx + toJy*toJy + toJz*toJz);
                if (toJLen > 0.001) {
                  // Inward normal is -n
                  const alignDot = (-nnx * toJx + -nny * toJy + -nnz * toJz) / toJLen;
                  // More permissive alignment (> 0 means roughly in the right direction)
                  if (alignDot > 0 && dist < minDist) {
                    minDist = dist;
                    foundOpposing = true;
                  }
                }
              }
            }
          }
        }

        results[si] = minDist;

        // Track statistics
        if (minDist < actualMinThickness) {
          actualMinThickness = minDist;
        }
        if (minDist < minThreshold) {
          belowMinCount++;
        }

        if (si % 200 === 0) {
          self.postMessage({ type: 'progress', progress: 0.2 + (si / sampleIndices.length) * 0.8 });
        }
      }

      self.postMessage({
        type: 'log',
        message: 'Analysis complete: ' + belowMinCount + ' samples below ' + minThreshold + 'mm threshold. Min detected: ' + actualMinThickness.toFixed(3) + 'mm'
      });
      self.postMessage({ type: 'complete', results, sampleIndices });
    };
  `;

  const blob = new Blob([workerCode], { type: 'application/javascript' });
  return new Worker(URL.createObjectURL(blob));
}

// Fast thickness calculation using Web Worker with better sampling
function calculateThicknessFastWorker(
  geometry: THREE.BufferGeometry,
  onProgress?: (progress: number) => void,
  minThreshold: number = 0.5
): Promise<Float32Array> {
  return new Promise((resolve, reject) => {
    const positions = geometry.attributes.position.array as Float32Array;
    const normals = geometry.attributes.normal.array as Float32Array;
    const vertexCount = positions.length / 3;

    // Increased sampling for better accuracy - 2000 vertices max
    const MAX_SAMPLES = 2000;
    const sampleRate = Math.max(1, Math.floor(vertexCount / MAX_SAMPLES));
    const sampleIndices: number[] = [];
    for (let i = 0; i < vertexCount; i += sampleRate) {
      sampleIndices.push(i);
    }

    console.log(`Sampling ${sampleIndices.length} of ${vertexCount} vertices`);
    onProgress?.(0.1);

    const worker = createFastThicknessWorker();

    worker.onmessage = (e) => {
      if (e.data.type === 'progress') {
        onProgress?.(e.data.progress);
      } else if (e.data.type === 'log') {
        console.log('[Worker]', e.data.message);
      } else if (e.data.type === 'complete') {
        const results = e.data.results as Float32Array;
        const indices = e.data.sampleIndices as number[];

        // Create full thickness array with interpolation
        const thickness = new Float32Array(vertexCount);
        thickness.fill(10); // Default to max

        for (let si = 0; si < indices.length; si++) {
          const idx = indices[si];
          const val = results[si];
          // Fill this sample and nearby vertices
          for (let j = 0; j < sampleRate && idx + j < vertexCount; j++) {
            thickness[idx + j] = val;
          }
        }

        worker.terminate();
        onProgress?.(1);
        resolve(thickness);
      }
    };

    worker.onerror = (e) => {
      worker.terminate();
      reject(e);
    };

    worker.postMessage({
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      sampleIndices,
      minThreshold
    });
  });
}

// Apply vertex colors based on thickness heatmap
function applyHeatmapColors(
  geometry: THREE.BufferGeometry,
  thicknessData: Float32Array,
  minThickness: number,
  warningThickness: number,
  maxThickness: number
): void {
  const count = thicknessData.length
  const colors = new Float32Array(count * 3)

  for (let i = 0; i < count; i++) {
    const color = getHeatmapColor(thicknessData[i], minThickness, warningThickness, maxThickness)
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
}

// Grid floor component matching Hubs style
function GridFloor() {
  return (
    <Grid
      position={[0, -0.01, 0]}
      args={[200, 200]}
      cellSize={10}
      cellThickness={0.5}
      cellColor="#404040"
      sectionSize={50}
      sectionThickness={1}
      sectionColor="#505050"
      fadeDistance={400}
      fadeStrength={1}
      followCamera={false}
    />
  )
}

// Scale bar component
function ScaleBar() {
  const { camera, size } = useThree()

  return (
    <Html
      position={[50, 0, 50]}
      style={{
        color: 'white',
        fontSize: '12px',
        fontFamily: 'Inter, sans-serif',
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
      }}
    >
      <div className="flex items-center gap-1">
        <div className="w-16 h-px bg-white" />
        <span>10 mm</span>
      </div>
    </Html>
  )
}

// Demo mesh component (creates a sample box geometry)
function DemoMesh() {
  const { viewMode, analysisOverlay } = useStore()
  const meshRef = useRef<THREE.Mesh>(null)

  // Create sample geometry (box with some features)
  const geometry = useMemo(() => {
    const geo = new THREE.BoxGeometry(88, 25, 131)
    geo.translate(0, 12.5, 0)
    return geo
  }, [])

  // Determine material based on view mode and analysis overlay
  const material = useMemo(() => {
    if (analysisOverlay === 'thinWalls') {
      return new THREE.MeshStandardMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
      })
    }

    if (analysisOverlay === 'intricateDetails') {
      return new THREE.MeshStandardMaterial({
        color: '#00C853',
        transparent: false,
        side: THREE.DoubleSide,
      })
    }

    switch (viewMode) {
      case 'xray':
        return new THREE.MeshStandardMaterial({
          color: '#808080',
          transparent: true,
          opacity: 0.3,
          side: THREE.DoubleSide,
        })
      case 'wireframe':
          return new THREE.MeshBasicMaterial({
            color: '#00ffff',
            wireframe: true,
          })
        default:
          return new THREE.MeshStandardMaterial({
            color: '#6b7280',
            roughness: 0.5,
            metalness: 0.1,
          })
      }
    }, [viewMode, analysisOverlay])

    if (!geometry) return null

  return (
    <mesh ref={meshRef} geometry={geometry} material={material} castShadow receiveShadow>
      {/* Add edge lines for solid mode */}
      {viewMode === 'solid' && (
        <lineSegments>
          <edgesGeometry args={[geometry]} />
          <lineBasicMaterial color="#404040" />
        </lineSegments>
      )}
    </mesh>
  )
}

// STL Mesh component for loading actual STL files with heatmap support
interface STLMeshProps {
  url: string
}

function STLMesh({ url }: STLMeshProps) {
  const { viewMode, analysisOverlay, material: selectedMaterial, setAnalysisResults, analysisResults } = useStore()
  const meshRef = useRef<THREE.Mesh>(null)
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null)
  const [heatmapGeometry, setHeatmapGeometry] = useState<THREE.BufferGeometry | null>(null)
  const [isCalculating, setIsCalculating] = useState(false)
  const [progress, setProgress] = useState(0)
  const hasCalculatedRef = useRef(false)

  // Get material-specific thresholds
  const currentMaterial = getMaterialByName(selectedMaterial)
  const minThickness = currentMaterial?.rules.minWallThickness ?? 0.5
  const warningThickness = currentMaterial?.rules.recommendedWallThickness ?? 1.0
  const maxThickness = warningThickness * 2

  // Load STL geometry (without heatmap calculation)
  useEffect(() => {
    const loader = new STLLoader()
    loader.load(url, (geo) => {
      geo.center()
      geo.computeVertexNormals()
      setGeometry(geo)
      hasCalculatedRef.current = false
      setHeatmapGeometry(null)
    })
  }, [url])

  // Calculate heatmap only when overlay is activated (lazy calculation)
  useEffect(() => {
    if (
      (analysisOverlay === 'thinWalls' || analysisOverlay === 'intricateDetails') &&
      geometry &&
      !heatmapGeometry &&
      !isCalculating &&
      !hasCalculatedRef.current
    ) {
      setIsCalculating(true)
      setProgress(0)
      hasCalculatedRef.current = true

      const heatGeo = geometry.clone()

      console.log(`Starting wall thickness analysis for ${selectedMaterial}...`)
      console.log(`Thresholds: min=${minThickness}mm, warning=${warningThickness}mm, max=${maxThickness}mm`)

      // Use the Web Worker-based fast algorithm with material-specific thresholds
      calculateThicknessFastWorker(heatGeo, (p) => setProgress(p), minThickness)
        .then((thicknessData) => {
          console.log('Wall thickness estimation complete')
          applyHeatmapColors(heatGeo, thicknessData, minThickness, warningThickness, maxThickness)
          setHeatmapGeometry(heatGeo)
          setIsCalculating(false)

          // Analyze thickness data and update store with thin wall issues
          const positions = heatGeo.attributes.position.array as Float32Array
          const issues: AnalysisIssue[] = []
          let globalMinThickness = Infinity

          // Find all vertices below the minimum threshold
          for (let i = 0; i < thicknessData.length; i++) {
            const thickness = thicknessData[i]
            if (thickness < globalMinThickness) {
              globalMinThickness = thickness
            }

            // Only record issues for vertices significantly below threshold
            if (thickness < minThickness) {
              const x = positions[i * 3]
              const y = positions[i * 3 + 1]
              const z = positions[i * 3 + 2]

              // Avoid duplicate issues for nearby vertices
              const isDuplicate = issues.some(issue => {
                const dist = Math.sqrt(
                  Math.pow(issue.location[0] - x, 2) +
                  Math.pow(issue.location[1] - y, 2) +
                  Math.pow(issue.location[2] - z, 2)
                )
                return dist < 2 // 2mm proximity threshold
              })

              if (!isDuplicate) {
                issues.push({
                  type: 'error',
                  location: [x, y, z],
                  value: thickness,
                  message: `Wall thickness ${thickness.toFixed(2)}mm is below minimum ${minThickness}mm`
                })
              }
            }
          }

          // Count warning regions too
          let warningCount = 0
          for (let i = 0; i < thicknessData.length; i++) {
            if (thicknessData[i] >= minThickness && thicknessData[i] < warningThickness) {
              warningCount++
            }
          }

          console.log(`Found ${issues.length} thin wall regions, ${warningCount} warning vertices`)
          console.log(`Minimum thickness detected: ${globalMinThickness.toFixed(3)}mm`)

          // Update the store with analysis results
          const hasThinWalls = issues.length > 0
          setAnalysisResults({
            thinWalls: {
              passed: !hasThinWalls,
              issues: issues,
              minThickness: globalMinThickness < 10 ? globalMinThickness : undefined
            },
            intricateDetails: analysisResults?.intricateDetails ?? {
              passed: true,
              issues: [],
              minFeatureSize: undefined
            },
            meshIntegrity: analysisResults?.meshIntegrity ?? {
              passed: true,
              nonManifoldEdges: 0,
              boundaryEdges: 0,
              intersectingFaces: 0
            }
          })
        })
        .catch((err) => {
          console.error('Wall thickness estimation failed:', err)
          setIsCalculating(false)
        })
    }
  }, [analysisOverlay, geometry, heatmapGeometry, isCalculating, minThickness, warningThickness, maxThickness, selectedMaterial, setAnalysisResults, analysisResults])

  // Choose geometry based on overlay mode
  const activeGeometry = analysisOverlay !== 'none' && heatmapGeometry ? heatmapGeometry : geometry

  const material = useMemo(() => {
    // Heatmap overlay modes use vertex colors
    if ((analysisOverlay === 'thinWalls' || analysisOverlay === 'intricateDetails') && heatmapGeometry) {
      return new THREE.MeshStandardMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.6,
        metalness: 0.1,
      })
    }

    if (analysisOverlay === 'meshIntegrity') {
      return new THREE.MeshStandardMaterial({
        color: '#4a90d9',
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
      })
    }

    switch (viewMode) {
      case 'xray':
        return new THREE.MeshStandardMaterial({
          color: '#808080',
          transparent: true,
          opacity: 0.3,
          side: THREE.DoubleSide,
        })
      case 'wireframe':
        return new THREE.MeshBasicMaterial({
          color: '#00ffff',
          wireframe: true,
        })
      default:
        return new THREE.MeshStandardMaterial({
          color: '#6b7280',
          roughness: 0.5,
          metalness: 0.1,
        })
    }
  }, [viewMode, analysisOverlay, heatmapGeometry])

  if (!activeGeometry) return null

  return (
    <>
      {/* Loading indicator for heatmap calculation */}
      {isCalculating && (
        <Html center>
          <div className="px-4 py-3 bg-gray-900/95 text-white rounded-lg text-sm flex flex-col items-center gap-2">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
              <span>Analyzing wall thickness...</span>
            </div>
            <div className="w-48 h-2 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-500 transition-all duration-300"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            <span className="text-xs text-gray-400">{Math.round(progress * 100)}%</span>
          </div>
        </Html>
      )}

      <mesh ref={meshRef} geometry={activeGeometry} material={material} castShadow receiveShadow>
        {viewMode === 'solid' && analysisOverlay === 'none' && geometry && (
          <lineSegments>
            <edgesGeometry args={[geometry]} />
            <lineBasicMaterial color="#404040" />
          </lineSegments>
        )}
      </mesh>
    </>
  )
}

// Measurement points display
function MeasurementDisplay() {
  const { measurementPoints, measurementActive } = useStore()

  if (!measurementActive || measurementPoints.length === 0) return null

  // Show first point if only one point selected
  if (measurementPoints.length === 1) {
    const p1 = measurementPoints[0]
    return (
      <group>
        <mesh position={p1}>
          <sphereGeometry args={[1.5, 16, 16]} />
          <meshBasicMaterial color="#FFD700" />
        </mesh>
        <Html position={[p1[0], p1[1] + 5, p1[2]]} center>
          <div className="px-2 py-1 bg-gray-900 text-yellow-400 text-xs rounded">
            Click another point to measure
          </div>
        </Html>
      </group>
    )
  }

  const [p1, p2] = measurementPoints
  const distance = Math.sqrt(
    Math.pow(p2[0] - p1[0], 2) +
    Math.pow(p2[1] - p1[1], 2) +
    Math.pow(p2[2] - p1[2], 2)
  )

  const midpoint: [number, number, number] = [
    (p1[0] + p2[0]) / 2,
    (p1[1] + p2[1]) / 2,
    (p1[2] + p2[2]) / 2,
  ]

  return (
    <group>
      {/* Measurement line */}
      <line>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={2}
            array={new Float32Array([...p1, ...p2])}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#FFD700" linewidth={2} />
      </line>

      {/* End points */}
      <mesh position={p1}>
        <sphereGeometry args={[1.5, 16, 16]} />
        <meshBasicMaterial color="#FFD700" />
      </mesh>
      <mesh position={p2}>
        <sphereGeometry args={[1.5, 16, 16]} />
        <meshBasicMaterial color="#FFD700" />
      </mesh>

      {/* Distance label */}
      <Html position={midpoint} center>
        <div className="px-3 py-2 bg-gray-900 text-yellow-400 text-sm rounded font-mono shadow-lg">
          {distance.toFixed(2)} mm
        </div>
      </Html>
    </group>
  )
}

// Camera controller for reset and projection mode
function CameraController() {
  const { projectionMode, resetCamera } = useStore()
  const { camera, size, set } = useThree()
  const controlsRef = useRef<any>(null)

  // Handle projection mode changes
  useEffect(() => {
    const aspect = size.width / size.height
    const frustumSize = 200

    if (projectionMode === 'orthographic') {
      // Convert to orthographic-like view by adjusting FOV and position
      if (camera instanceof THREE.PerspectiveCamera) {
        // Move camera far away and reduce FOV to simulate orthographic
        const currentPos = camera.position.clone()
        const distance = currentPos.length()
        const newDistance = distance * 2.5
        camera.position.normalize().multiplyScalar(newDistance)
        camera.fov = 10 // Very narrow FOV simulates orthographic
        camera.updateProjectionMatrix()
      }
    } else {
      // Restore perspective view
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.position.set(150, 100, 150)
        camera.fov = 45
        camera.updateProjectionMatrix()
      }
    }
  }, [projectionMode, camera, size])

  useEffect(() => {
    // Reset camera position
    if (projectionMode === 'perspective') {
      camera.position.set(150, 100, 150)
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = 45
        camera.updateProjectionMatrix()
      }
    } else {
      camera.position.set(375, 250, 375)
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = 10
        camera.updateProjectionMatrix()
      }
    }
    camera.lookAt(0, 0, 0)
  }, [resetCamera, camera, projectionMode])

  return null
}

// Main click handler for measurements
function MeasurementHandler() {
  const { measurementActive, addMeasurementPoint, measurementPoints } = useStore()
  const { raycaster, camera, scene, gl } = useThree()

  useEffect(() => {
    if (!measurementActive) return

    const handleClick = (event: MouseEvent) => {
      // Get canvas bounds
      const canvas = gl.domElement
      const rect = canvas.getBoundingClientRect()

      // Calculate normalized device coordinates
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      const y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      // Update raycaster
      raycaster.setFromCamera({ x, y }, camera)

      // Find all meshes in the scene
      const meshes: THREE.Mesh[] = []
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh && object.geometry) {
          meshes.push(object)
        }
      })

      // Perform raycasting
      const intersects = raycaster.intersectObjects(meshes, true)

      if (intersects.length > 0) {
        const point = intersects[0].point
        console.log('Measurement point:', point.x.toFixed(2), point.y.toFixed(2), point.z.toFixed(2))
        addMeasurementPoint([point.x, point.y, point.z])
      }
    }

    const canvas = gl.domElement
    canvas.addEventListener('click', handleClick)

    return () => {
      canvas.removeEventListener('click', handleClick)
    }
  }, [measurementActive, addMeasurementPoint, raycaster, camera, scene, gl])

  // Show cursor indicator when measurement is active
  useEffect(() => {
    const canvas = gl.domElement
    if (measurementActive) {
      canvas.style.cursor = 'crosshair'
    } else {
      canvas.style.cursor = 'grab'
    }
    return () => {
      canvas.style.cursor = 'grab'
    }
  }, [measurementActive, gl])

  return null
}

// Thickness check handler - click to show wall thickness at a point
function ThicknessCheckHandler() {
  const { thicknessCheckMode, setLastThicknessResult } = useStore()
  const { raycaster, camera, scene, gl } = useThree()

  useEffect(() => {
    if (!thicknessCheckMode) return

    const handleClick = (event: MouseEvent) => {
      // Get canvas bounds
      const canvas = gl.domElement
      const rect = canvas.getBoundingClientRect()

      // Calculate normalized device coordinates
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      const y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      // Update raycaster
      raycaster.setFromCamera({ x, y }, camera)

      // Find meshes with vertex colors (heatmap applied)
      const meshes: THREE.Mesh[] = []
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh && object.geometry && object.geometry.attributes.color) {
          meshes.push(object)
        }
      })

      // Perform raycasting
      const intersects = raycaster.intersectObjects(meshes, true)

      if (intersects.length > 0) {
        const intersection = intersects[0]
        const point = intersection.point
        const mesh = intersection.object as THREE.Mesh
        const geometry = mesh.geometry

        if (geometry.attributes.color && intersection.face) {
          // Get the vertex colors at the intersection face
          const colors = geometry.attributes.color.array as Float32Array
          const face = intersection.face

          // Get vertex indices for the face
          const indices = [face.a, face.b, face.c]

          // Calculate barycentric interpolation for more accurate color
          // For simplicity, use nearest vertex color
          let nearestVertex = face.a
          let minDist = Infinity

          const positions = geometry.attributes.position.array as Float32Array
          for (const idx of indices) {
            const vx = positions[idx * 3]
            const vy = positions[idx * 3 + 1]
            const vz = positions[idx * 3 + 2]

            // Transform to world space
            const worldPos = new THREE.Vector3(vx, vy, vz)
            mesh.localToWorld(worldPos)

            const dist = point.distanceTo(worldPos)
            if (dist < minDist) {
              minDist = dist
              nearestVertex = idx
            }
          }

          // Get the color at nearest vertex
          const r = colors[nearestVertex * 3]
          const g = colors[nearestVertex * 3 + 1]
          const b = colors[nearestVertex * 3 + 2]

          // Convert color back to thickness estimate
          // Red (1,0,0) = min thickness, Yellow (1,1,0) = warning, Green (0,1,0) = max
          let thickness: number

          if (r >= 0.99 && g < 0.1) {
            // Pure red = minimum or below
            thickness = 0.1
          } else if (r >= 0.9 && g > 0.1) {
            // Red to yellow gradient (r=1, g varies from 0 to 1)
            // This represents min to warning range
            const currentMaterial = useStore.getState().material
            const matData = getMaterialByName(currentMaterial)
            const min = matData?.rules.minWallThickness ?? 0.5
            const warning = matData?.rules.recommendedWallThickness ?? 1.0
            thickness = min + g * (warning - min)
          } else if (g >= 0.9 && r > 0.1) {
            // Yellow to green gradient (g=1, r varies from 1 to 0)
            const currentMaterial = useStore.getState().material
            const matData = getMaterialByName(currentMaterial)
            const warning = matData?.rules.recommendedWallThickness ?? 1.0
            const max = warning * 2
            thickness = warning + (1 - r) * (max - warning)
          } else if (g >= 0.9 && r < 0.1) {
            // Pure green = max or above
            const currentMaterial = useStore.getState().material
            const matData = getMaterialByName(currentMaterial)
            const warning = matData?.rules.recommendedWallThickness ?? 1.0
            thickness = warning * 2
          } else {
            // Fallback interpolation
            thickness = g * 2 + 0.5
          }

          console.log(`Thickness at point: ${thickness.toFixed(2)}mm (color: r=${r.toFixed(2)}, g=${g.toFixed(2)}, b=${b.toFixed(2)})`)

          setLastThicknessResult({
            point: [point.x, point.y, point.z],
            thickness: thickness
          })
        }
      }
    }

    const canvas = gl.domElement
    canvas.addEventListener('click', handleClick)

    return () => {
      canvas.removeEventListener('click', handleClick)
    }
  }, [thicknessCheckMode, setLastThicknessResult, raycaster, camera, scene, gl])

  // Show cursor indicator when thickness check is active
  useEffect(() => {
    const canvas = gl.domElement
    if (thicknessCheckMode) {
      canvas.style.cursor = 'crosshair'
    }
    return () => {
      if (!useStore.getState().measurementActive) {
        canvas.style.cursor = 'grab'
      }
    }
  }, [thicknessCheckMode, gl])

  return null
}

// Display for thickness check result
function ThicknessResultDisplay() {
  const { lastThicknessResult, thicknessCheckMode, material: selectedMaterial } = useStore()

  if (!thicknessCheckMode || !lastThicknessResult) return null

  const currentMaterial = getMaterialByName(selectedMaterial)
  const minThickness = currentMaterial?.rules.minWallThickness ?? 0.5
  const warningThickness = currentMaterial?.rules.recommendedWallThickness ?? 1.0

  const { point, thickness } = lastThicknessResult

  // Determine status color
  let statusColor = '#22c55e' // green
  let statusText = 'OK'
  if (thickness < minThickness) {
    statusColor = '#ef4444' // red
    statusText = 'Too Thin!'
  } else if (thickness < warningThickness) {
    statusColor = '#eab308' // yellow
    statusText = 'Warning'
  }

  return (
    <group>
      {/* Marker sphere at click point */}
      <mesh position={point}>
        <sphereGeometry args={[2, 16, 16]} />
        <meshBasicMaterial color={statusColor} />
      </mesh>

      {/* Thickness label */}
      <Html position={[point[0], point[1] + 8, point[2]]} center>
        <div className="px-3 py-2 bg-gray-900 rounded-lg shadow-lg text-center min-w-[120px]">
          <div className="text-white text-lg font-mono font-bold">
            {thickness.toFixed(2)} mm
          </div>
          <div className="text-xs mt-1" style={{ color: statusColor }}>
            {statusText}
          </div>
          <div className="text-xs text-gray-400 mt-1">
            Min: {minThickness}mm
          </div>
        </div>
      </Html>
    </group>
  )
}

export default function Viewer3D() {
  const { projectionMode, meshUrl, panMode } = useStore()

  return (
    <div className="w-full h-full">
      <Canvas
        shadows
        camera={{
          position: [150, 100, 150],
          fov: 45,
          near: 0.1,
          far: 10000
        }}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        style={{ background: 'linear-gradient(180deg, #2d2d2d 0%, #1a1a1a 100%)' }}
      >
        <Suspense fallback={null}>
          {/* Lighting */}
          <ambientLight intensity={0.4} />
          <directionalLight
            position={[100, 100, 50]}
            intensity={0.8}
            castShadow
            shadow-mapSize={[2048, 2048]}
          />
          <directionalLight position={[-50, 50, -50]} intensity={0.3} />

          {/* Environment for reflections */}
          <Environment preset="studio" />

          {/* Grid floor */}
          <GridFloor />

          {/* The mesh */}
          {meshUrl ? (
            <STLMesh url={meshUrl} />
          ) : (
            <DemoMesh />
          )}

          {/* Measurement display */}
          <MeasurementDisplay />

          {/* Thickness result display */}
          <ThicknessResultDisplay />

          {/* Camera controls */}
          <OrbitControls
            enableDamping
            dampingFactor={0.05}
            minDistance={10}
            maxDistance={1000}
            target={[0, 12.5, 0]}
            enableRotate={!panMode}
            enablePan={true}
            mouseButtons={{
              LEFT: panMode ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE,
              MIDDLE: THREE.MOUSE.DOLLY,
              RIGHT: THREE.MOUSE.PAN
            }}
          />

          <CameraController />
          <MeasurementHandler />
          <ThicknessCheckHandler />
        </Suspense>
      </Canvas>
    </div>
  )
}
