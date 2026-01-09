import { useState, useCallback, Suspense, useEffect } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload } from 'lucide-react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Environment } from '@react-three/drei'
import { STLLoader } from 'three-stdlib'
import * as THREE from 'three'
import DFMAnalysisModal from './components/DFMAnalysisModal'
import PartSpecifications from './components/PartSpecifications'
import { useStore } from './store/useStore'
import { getMaterialByName, MaterialVisualProperties } from './data/materials'

interface PreviewMeshProps {
  url: string
  visualProps: MaterialVisualProperties
}

function PreviewMesh({ url, visualProps }: PreviewMeshProps) {
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null)

  useEffect(() => {
    const loader = new STLLoader()
    loader.load(url, (geo) => {
      geo.center()
      geo.computeVertexNormals()

      // Scale to fit in view
      geo.computeBoundingBox()
      const box = geo.boundingBox!
      const size = new THREE.Vector3()
      box.getSize(size)
      const maxDim = Math.max(size.x, size.y, size.z)
      const scale = 50 / maxDim
      geo.scale(scale, scale, scale)

      setGeometry(geo)
    })
  }, [url])

  if (!geometry) return null

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshPhysicalMaterial
        color={visualProps.baseColor}
        roughness={visualProps.roughness}
        metalness={visualProps.metalness}
        transparent={visualProps.transparent}
        opacity={visualProps.opacity}
        clearcoat={visualProps.clearcoat || 0}
        clearcoatRoughness={visualProps.clearcoatRoughness || 0}
        envMapIntensity={visualProps.envMapIntensity || 1}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

function App() {
  const [showAnalysis, setShowAnalysis] = useState(false)
  const {
    meshData,
    setMeshData,
    fileName,
    setFileName,
    technology,
    material,
    isLoading,
    setIsLoading,
    setAnalysisResults
  } = useStore()

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return

    setFileName(file.name)
    setIsLoading(true)

    try {
      // Create a blob URL for the STL file to load directly in browser
      const fileUrl = URL.createObjectURL(file)

      // Store the URL for the 3D viewer to load
      useStore.getState().setMeshUrl(fileUrl)

      // Set placeholder mesh data (the actual geometry is loaded via URL)
      setMeshData({
        vertices: [],
        faces: [],
        normals: [],
        boundingBox: { min: [0, 0, 0], max: [100, 100, 100] }
      })

      // Set default analysis results (would come from backend in production)
      setAnalysisResults({
        thinWalls: { passed: true, issues: [] },
        intricateDetails: { passed: true, issues: [] },
        meshIntegrity: {
          passed: true,
          nonManifoldEdges: 0,
          boundaryEdges: 0,
          intersectingFaces: 0
        }
      })
    } catch (error) {
      console.error('Error processing file:', error)
    } finally {
      setIsLoading(false)
    }
  }, [setMeshData, setFileName, setIsLoading, setAnalysisResults])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'model/stl': ['.stl'],
      'model/step': ['.step', '.stp'],
      'application/octet-stream': ['.stl', '.step', '.stp']
    },
    maxFiles: 1
  })

  return (
    <div className="h-full w-full bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-teal-500 rounded-lg flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-semibold text-gray-900">DFM Analyzer</h1>
            <p className="text-sm text-gray-500">3D Printing Manufacturability Analysis</p>
          </div>
        </div>

        {fileName && (
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">
              {technology} | {material}
            </span>
          </div>
        )}
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {!meshData ? (
          // Upload Zone
          <div className="flex-1 flex items-center justify-center p-8">
            <div
              {...getRootProps()}
              className={`
                w-full max-w-2xl h-80 border-2 border-dashed rounded-2xl
                flex flex-col items-center justify-center gap-4 cursor-pointer
                transition-all duration-300
                ${isDragActive
                  ? 'border-teal-500 bg-teal-50'
                  : 'border-gray-300 hover:border-teal-400 hover:bg-gray-50'}
              `}
            >
              <input {...getInputProps()} />
              <div className={`
                w-16 h-16 rounded-full flex items-center justify-center
                ${isDragActive ? 'bg-teal-500' : 'bg-gray-100'}
              `}>
                <Upload className={`w-8 h-8 ${isDragActive ? 'text-white' : 'text-gray-400'}`} />
              </div>
              <div className="text-center">
                <p className="text-lg font-medium text-gray-700">
                  {isDragActive ? 'Drop your file here' : 'Drag & drop your CAD file'}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  Supports STL, STEP files
                </p>
              </div>
              <button className="mt-4 px-6 py-2 bg-teal-500 text-white rounded-lg font-medium hover:bg-teal-600 transition-colors">
                Browse Files
              </button>
            </div>
          </div>
        ) : (
          // Part Specifications & Preview
          <div className="flex-1 flex">
            <PartSpecifications />

            {/* Part Preview */}
            <div className="flex-1 bg-gray-100 p-8 flex flex-col items-center justify-center">
              <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
                {/* 3D Preview Thumbnail */}
                <div className="aspect-square bg-gray-100 rounded-lg mb-4 overflow-hidden">
                  {useStore.getState().meshUrl ? (() => {
                    const currentMaterial = getMaterialByName(material)
                    const visualProps = currentMaterial?.visual || {
                      baseColor: '#6b7280',
                      roughness: 0.5,
                      metalness: 0,
                      opacity: 1,
                      transparent: false
                    }
                    return (
                      <Canvas
                        camera={{ position: [80, 50, 80], fov: 45 }}
                        gl={{ antialias: true, preserveDrawingBuffer: true }}
                        style={{ background: 'linear-gradient(180deg, #f3f4f6 0%, #e5e7eb 100%)' }}
                      >
                        <Suspense fallback={null}>
                          <ambientLight intensity={0.5} />
                          <directionalLight position={[50, 50, 25]} intensity={0.8} />
                          <Environment preset="studio" />
                          <PreviewMesh url={useStore.getState().meshUrl!} visualProps={visualProps} />
                          <OrbitControls enableZoom={false} autoRotate autoRotateSpeed={2} />
                        </Suspense>
                      </Canvas>
                    )
                  })() : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      <svg className="w-24 h-24" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                          d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                      </svg>
                    </div>
                  )}
                </div>

                {/* View DFM Analysis Button */}
                <button
                  onClick={() => setShowAnalysis(true)}
                  className="w-full py-3 bg-teal-500 text-white rounded-lg font-medium hover:bg-teal-600 transition-colors"
                >
                  View DFM analysis
                </button>

                {/* File Info */}
                <p className="text-center text-sm text-gray-600 mt-4">{fileName}</p>

                {/* Part Details */}
                <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Technology</span>
                    <span className="text-gray-900">3D printing</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Process</span>
                    <span className="text-gray-900">{technology}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Material</span>
                    <span className="text-gray-900">{material}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Dimensions</span>
                    <span className="text-gray-900">88 × 131 × 25 mm</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* DFM Analysis Modal */}
      {showAnalysis && (
        <DFMAnalysisModal onClose={() => setShowAnalysis(false)} />
      )}

      {/* Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-8 flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-600 font-medium">Analyzing your model...</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
