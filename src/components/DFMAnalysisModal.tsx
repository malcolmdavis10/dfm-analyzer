import { X, ChevronDown, ChevronUp, Check, AlertCircle, AlertTriangle } from 'lucide-react'
import { useState, useMemo } from 'react'
import { useStore } from '../store/useStore'
import { getMaterialByName } from '../data/materials'
import Viewer3D from './Viewer3D'
import ViewerToolbar from './ViewerToolbar'
import MeshIntegrityToggles from './MeshIntegrityToggles'

interface DFMAnalysisModalProps {
  onClose: () => void
}

interface AnalysisSectionProps {
  title: string
  passed: boolean
  children: React.ReactNode
  defaultOpen?: boolean
  onClick?: () => void
  isActive?: boolean
}

function AnalysisSection({ title, passed, children, defaultOpen = true, onClick, isActive }: AnalysisSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <div
      className={`analysis-section ${passed ? 'passed' : 'error'} bg-white rounded-lg border border-gray-200 overflow-hidden cursor-pointer transition-all ${isActive ? 'ring-2 ring-teal-500' : ''}`}
      onClick={onClick}
    >
      <div
        className="flex items-center justify-between p-4 hover:bg-gray-50"
        onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen) }}
      >
        <div className="flex items-center gap-3">
          {passed ? (
            <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center">
              <Check className="w-3 h-3 text-green-600" />
            </div>
          ) : (
            <div className="w-5 h-5 rounded-full bg-red-100 flex items-center justify-center">
              <AlertCircle className="w-3 h-3 text-red-600" />
            </div>
          )}
          <span className="font-medium text-gray-900">{title}</span>
        </div>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-gray-400" />
        ) : (
          <ChevronDown className="w-4 h-4 text-gray-400" />
        )}
      </div>
      {isOpen && (
        <div className="px-4 pb-4 pt-0">
          {children}
        </div>
      )}
    </div>
  )
}

export default function DFMAnalysisModal({ onClose }: DFMAnalysisModalProps) {
  const {
    fileName,
    technology,
    material,
    analysisResults,
    analysisOverlay,
    setAnalysisOverlay
  } = useStore()

  // Get material-specific thresholds for the legend
  const currentMaterial = useMemo(() => getMaterialByName(material), [material])
  const minThickness = currentMaterial?.rules.minWallThickness ?? 0.5
  const warningThickness = currentMaterial?.rules.recommendedWallThickness ?? 1.0
  const maxThickness = warningThickness * 2

  const thinWallsPassed = analysisResults?.thinWalls.passed ?? true
  const intricateDetailsPassed = analysisResults?.intricateDetails.passed ?? true
  const meshIntegrityPassed = analysisResults?.meshIntegrity.passed ?? true
  const allPassed = thinWallsPassed && intricateDetailsPassed && meshIntegrityPassed

  return (
    <div className="fixed inset-0 z-50 flex bg-gray-900">
      {/* Left Panel - Analysis Results */}
      <div className="w-[320px] bg-white flex flex-col border-r border-gray-200">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <h3 className="font-medium text-gray-900 truncate">{fileName}</h3>
          <p className="text-sm text-gray-500">3D printing | {material} | {technology}</p>
        </div>

        {/* Manufacturability Analysis Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <h2 className="font-semibold text-gray-900">Manufacturability analysis</h2>
              <p className={`text-sm ${allPassed ? 'text-green-600' : 'text-red-600'}`}>
                {allPassed ? 'Passed initial checks' : 'Issues detected'}
              </p>
            </div>
          </div>
        </div>

        {/* Analysis Sections */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {/* Thin Walls */}
          <AnalysisSection
            title="Thin walls"
            passed={thinWallsPassed}
            onClick={() => setAnalysisOverlay(analysisOverlay === 'thinWalls' ? 'none' : 'thinWalls')}
            isActive={analysisOverlay === 'thinWalls'}
          >
            {thinWallsPassed ? (
              <p className="text-sm text-gray-500">No thin walls detected</p>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-red-600">
                  {analysisResults?.thinWalls.issues.length} thin wall region(s) detected
                </p>
                <p className="text-xs text-gray-500">
                  Minimum thickness: {analysisResults?.thinWalls.minThickness?.toFixed(2)} mm
                </p>
              </div>
            )}
          </AnalysisSection>

          {/* Intricate Details */}
          <AnalysisSection
            title="Intricate details"
            passed={intricateDetailsPassed}
            onClick={() => setAnalysisOverlay(analysisOverlay === 'intricateDetails' ? 'none' : 'intricateDetails')}
            isActive={analysisOverlay === 'intricateDetails'}
          >
            {intricateDetailsPassed ? (
              <p className="text-sm text-gray-500">No intricate details detected</p>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-red-600">
                  {analysisResults?.intricateDetails.issues.length} small feature(s) detected
                </p>
                <p className="text-xs text-gray-500">
                  Minimum feature size: {analysisResults?.intricateDetails.minFeatureSize?.toFixed(2)} mm
                </p>
              </div>
            )}
          </AnalysisSection>

          {/* Mesh Integrity */}
          <AnalysisSection
            title="Mesh integrity"
            passed={meshIntegrityPassed}
            onClick={() => setAnalysisOverlay(analysisOverlay === 'meshIntegrity' ? 'none' : 'meshIntegrity')}
            isActive={analysisOverlay === 'meshIntegrity'}
          >
            <div className="space-y-2 text-sm text-gray-500">
              <div className="flex items-center gap-2">
                {analysisResults?.meshIntegrity.nonManifoldEdges === 0 ? (
                  <Check className="w-4 h-4 text-green-500" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-orange-500" />
                )}
                <span>
                  {analysisResults?.meshIntegrity.nonManifoldEdges === 0
                    ? 'No non-manifold edges'
                    : `${analysisResults?.meshIntegrity.nonManifoldEdges} non-manifold edge(s)`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {analysisResults?.meshIntegrity.boundaryEdges === 0 ? (
                  <Check className="w-4 h-4 text-green-500" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-orange-500" />
                )}
                <span>
                  {analysisResults?.meshIntegrity.boundaryEdges === 0
                    ? 'No boundary edges'
                    : `${analysisResults?.meshIntegrity.boundaryEdges} boundary edge(s)`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {analysisResults?.meshIntegrity.intersectingFaces === 0 ? (
                  <Check className="w-4 h-4 text-green-500" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-red-500" />
                )}
                <span>
                  {analysisResults?.meshIntegrity.intersectingFaces === 0
                    ? 'No intersecting faces'
                    : `${analysisResults?.meshIntegrity.intersectingFaces} intersecting face(s)`}
                </span>
              </div>
            </div>
          </AnalysisSection>
        </div>
      </div>

      {/* Right Panel - 3D Viewer */}
      <div className="flex-1 flex flex-col relative">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 flex items-center gap-2 px-4 py-2 bg-gray-800/80 text-white rounded-lg hover:bg-gray-700 transition-colors"
        >
          <X className="w-4 h-4" />
          Close
        </button>

        {/* 3D Viewer */}
        <div className="flex-1 relative">
          <Viewer3D />

          {/* Mesh Integrity Toggles */}
          {analysisOverlay === 'meshIntegrity' && <MeshIntegrityToggles />}

          {/* Heatmap Color Legend */}
          {(analysisOverlay === 'thinWalls' || analysisOverlay === 'intricateDetails') && (
            <div className="absolute top-4 left-4 bg-gray-900/90 rounded-lg p-3 text-white text-sm">
              <div className="font-medium mb-2">
                {analysisOverlay === 'thinWalls' ? 'Wall Thickness' : 'Feature Size'}
              </div>
              <div className="flex items-center gap-2">
                <div
                  className="w-4 h-24 rounded"
                  style={{
                    background: 'linear-gradient(to bottom, #00ff00 0%, #ffff00 40%, #ff0000 100%)'
                  }}
                />
                <div className="flex flex-col justify-between h-24 text-xs">
                  <span>≥ {maxThickness.toFixed(1)} mm</span>
                  <span>{warningThickness.toFixed(1)} mm</span>
                  <span>≤ {minThickness.toFixed(2)} mm</span>
                </div>
              </div>
              <div className="mt-2 pt-2 border-t border-gray-700 text-xs text-gray-400">
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-green-500" />
                  <span>Safe</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-yellow-500" />
                  <span>Warning</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  <span>Error - Too thin</span>
                </div>
              </div>
            </div>
          )}

          {/* Analysis Overlay Label */}
          {analysisOverlay !== 'none' && (
            <div className="absolute bottom-20 left-1/2 -translate-x-1/2 px-4 py-2 bg-gray-900/90 text-white rounded-lg text-sm flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${
                analysisOverlay === 'thinWalls' ? 'bg-red-500' :
                analysisOverlay === 'intricateDetails' ? 'bg-orange-500' :
                'bg-blue-500'
              }`} />
              {analysisOverlay === 'thinWalls' && `Walls too thin for ${technology}`}
              {analysisOverlay === 'intricateDetails' && `Details too small for ${technology}`}
              {analysisOverlay === 'meshIntegrity' && 'Mesh integrity issues'}
            </div>
          )}
        </div>

        {/* Toolbar */}
        <ViewerToolbar />
      </div>
    </div>
  )
}
