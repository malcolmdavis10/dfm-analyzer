import {
  Ruler,
  RotateCcw,
  Camera,
  Hand,
  Crosshair
} from 'lucide-react'
import { useStore } from '../store/useStore'

// Custom icons for view modes
function SolidViewIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className={active ? 'text-teal-500' : 'text-gray-600'}>
      <circle cx="12" cy="12" r="8" fill="currentColor" opacity="0.3" stroke="currentColor" strokeWidth="2"/>
    </svg>
  )
}

function XRayViewIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className={active ? 'text-teal-500' : 'text-gray-600'}>
      <path d="M12 4L4 8V16L12 20L20 16V8L12 4Z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M4 8L12 12M12 12L20 8M12 12V20" stroke="currentColor" strokeWidth="1.5"/>
    </svg>
  )
}

function WireframeViewIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className={active ? 'text-teal-500' : 'text-gray-600'}>
      <path d="M12 4L4 8V16L12 20L20 16V8L12 4Z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M4 8L12 12M12 12L20 8M12 12V20M12 4V12M4 16L12 12L20 16" stroke="currentColor" strokeWidth="1"/>
    </svg>
  )
}

function PerspectiveIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className={active ? 'text-teal-500' : 'text-gray-600'}>
      <path d="M3 8L12 4L21 8V16L12 20L3 16V8Z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </svg>
  )
}

function OrthographicIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className={active ? 'text-teal-500' : 'text-gray-600'}>
      <rect x="4" y="6" width="16" height="12" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </svg>
  )
}

interface ToolbarButtonProps {
  active?: boolean
  onClick: () => void
  tooltip: string
  children: React.ReactNode
}

function ToolbarButton({ active, onClick, tooltip, children }: ToolbarButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`
        toolbar-btn relative group
        ${active ? 'bg-gray-200' : 'hover:bg-gray-100'}
      `}
      title={tooltip}
    >
      {children}
      <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 text-xs text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
        {tooltip}
      </span>
    </button>
  )
}

function ToolbarDivider() {
  return <div className="w-px h-6 bg-gray-300 mx-1" />
}

export default function ViewerToolbar() {
  const {
    viewMode,
    setViewMode,
    projectionMode,
    setProjectionMode,
    measurementActive,
    setMeasurementActive,
    clearMeasurementPoints,
    triggerResetCamera,
    panMode,
    setPanMode,
    thicknessCheckMode,
    setThicknessCheckMode,
    analysisOverlay,
  } = useStore()

  // Only show thickness checker when thin walls overlay is active
  const showThicknessChecker = analysisOverlay === 'thinWalls' || analysisOverlay === 'intricateDetails'

  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1 px-3 py-2 bg-white rounded-lg shadow-lg border border-gray-200">
      {/* View Mode Group */}
      <ToolbarButton
        active={viewMode === 'solid'}
        onClick={() => setViewMode('solid')}
        tooltip="Solid view"
      >
        <SolidViewIcon active={viewMode === 'solid'} />
      </ToolbarButton>

      <ToolbarButton
        active={viewMode === 'xray'}
        onClick={() => setViewMode('xray')}
        tooltip="X-ray view"
      >
        <XRayViewIcon active={viewMode === 'xray'} />
      </ToolbarButton>

      <ToolbarButton
        active={viewMode === 'wireframe'}
        onClick={() => setViewMode('wireframe')}
        tooltip="Display Wireframe view"
      >
        <WireframeViewIcon active={viewMode === 'wireframe'} />
      </ToolbarButton>

      <ToolbarDivider />

      {/* Projection Mode Group */}
      <ToolbarButton
        active={projectionMode === 'perspective'}
        onClick={() => setProjectionMode('perspective')}
        tooltip="Display perspective projection"
      >
        <PerspectiveIcon active={projectionMode === 'perspective'} />
      </ToolbarButton>

      <ToolbarButton
        active={projectionMode === 'orthographic'}
        onClick={() => setProjectionMode('orthographic')}
        tooltip="Display orthographic projection"
      >
        <OrthographicIcon active={projectionMode === 'orthographic'} />
      </ToolbarButton>

      <ToolbarDivider />

      {/* Tools */}
      <ToolbarButton
        active={panMode}
        onClick={() => setPanMode(!panMode)}
        tooltip={panMode ? "Disable pan mode (return to orbit)" : "Enable pan mode"}
      >
        <Hand className={`w-5 h-5 ${panMode ? 'text-teal-500' : 'text-gray-600'}`} />
      </ToolbarButton>

      <ToolbarButton
        active={measurementActive}
        onClick={() => {
          if (measurementActive) {
            clearMeasurementPoints()
          }
          setMeasurementActive(!measurementActive)
          setThicknessCheckMode(false)
        }}
        tooltip="Measure distance"
      >
        <Ruler className={`w-5 h-5 ${measurementActive ? 'text-teal-500' : 'text-gray-600'}`} />
      </ToolbarButton>

      {/* Thickness Checker - only show when heatmap is active */}
      {showThicknessChecker && (
        <ToolbarButton
          active={thicknessCheckMode}
          onClick={() => {
            setThicknessCheckMode(!thicknessCheckMode)
            setMeasurementActive(false)
          }}
          tooltip="Check wall thickness at point"
        >
          <Crosshair className={`w-5 h-5 ${thicknessCheckMode ? 'text-teal-500' : 'text-gray-600'}`} />
        </ToolbarButton>
      )}

      <ToolbarDivider />

      {/* Reset & Screenshot */}
      <ToolbarButton
        active={false}
        onClick={triggerResetCamera}
        tooltip="Reset camera view"
      >
        <RotateCcw className="w-5 h-5 text-gray-600" />
      </ToolbarButton>

      <ToolbarButton
        active={false}
        onClick={() => {
          // Screenshot functionality
          const canvas = document.querySelector('canvas')
          if (canvas) {
            const link = document.createElement('a')
            link.download = 'dfm-analysis.png'
            link.href = canvas.toDataURL('image/png')
            link.click()
          }
        }}
        tooltip="Take screenshot"
      >
        <Camera className="w-5 h-5 text-gray-600" />
      </ToolbarButton>
    </div>
  )
}
