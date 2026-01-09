import { create } from 'zustand'

export interface MeshData {
  vertices: number[]
  faces: number[]
  normals: number[]
  boundingBox: {
    min: [number, number, number]
    max: [number, number, number]
  }
}

export interface AnalysisIssue {
  type: 'error' | 'warning'
  location: [number, number, number]
  value: number
  message: string
  faceIndices?: number[]
}

export interface AnalysisResults {
  thinWalls: {
    passed: boolean
    issues: AnalysisIssue[]
    minThickness?: number
  }
  intricateDetails: {
    passed: boolean
    issues: AnalysisIssue[]
    minFeatureSize?: number
  }
  meshIntegrity: {
    passed: boolean
    nonManifoldEdges: number
    boundaryEdges: number
    intersectingFaces: number
    nonManifoldEdgeLocations?: [number, number, number][]
    boundaryEdgeLocations?: [number, number, number][]
    intersectingFaceLocations?: [number, number, number][]
  }
}

export type ViewMode = 'solid' | 'xray' | 'wireframe'
export type ProjectionMode = 'perspective' | 'orthographic'
export type AnalysisOverlay = 'none' | 'thinWalls' | 'intricateDetails' | 'meshIntegrity'

export interface Technology {
  id: string
  name: string
  color: string
}

export interface Material {
  id: string
  name: string
  technologyId: string
  color: string
  rules: {
    minWallThickness: number
    minFeatureSize: number
    minHoleDiameter: number
    maxOverhangAngle: number
  }
}

interface StoreState {
  // File state
  fileName: string | null
  setFileName: (name: string | null) => void
  meshData: MeshData | null
  setMeshData: (data: MeshData | null) => void
  meshUrl: string | null
  setMeshUrl: (url: string | null) => void

  // Loading state
  isLoading: boolean
  setIsLoading: (loading: boolean) => void

  // Technology & Material
  technology: string
  setTechnology: (tech: string) => void
  material: string
  setMaterial: (mat: string) => void

  // Analysis results
  analysisResults: AnalysisResults | null
  setAnalysisResults: (results: AnalysisResults | null) => void

  // View state
  viewMode: ViewMode
  setViewMode: (mode: ViewMode) => void
  projectionMode: ProjectionMode
  setProjectionMode: (mode: ProjectionMode) => void
  analysisOverlay: AnalysisOverlay
  setAnalysisOverlay: (overlay: AnalysisOverlay) => void

  // Measurement tool
  measurementActive: boolean
  setMeasurementActive: (active: boolean) => void
  measurementPoints: [number, number, number][]
  addMeasurementPoint: (point: [number, number, number]) => void
  clearMeasurementPoints: () => void

  // Mesh integrity toggles
  showManifoldEdges: boolean
  setShowManifoldEdges: (show: boolean) => void
  showBoundaryEdges: boolean
  setShowBoundaryEdges: (show: boolean) => void
  showIntersectingFaces: boolean
  setShowIntersectingFaces: (show: boolean) => void

  // Pan mode
  panMode: boolean
  setPanMode: (active: boolean) => void

  // Thickness check mode
  thicknessCheckMode: boolean
  setThicknessCheckMode: (active: boolean) => void
  lastThicknessResult: { point: [number, number, number]; thickness: number } | null
  setLastThicknessResult: (result: { point: [number, number, number]; thickness: number } | null) => void

  // Camera
  resetCamera: boolean
  triggerResetCamera: () => void

  // Reset all
  reset: () => void
}

const initialState = {
  fileName: null,
  meshData: null,
  meshUrl: null,
  isLoading: false,
  technology: 'MJF',
  material: 'HP PA 12',
  analysisResults: null,
  viewMode: 'solid' as ViewMode,
  projectionMode: 'perspective' as ProjectionMode,
  analysisOverlay: 'none' as AnalysisOverlay,
  measurementActive: false,
  measurementPoints: [] as [number, number, number][],
  showManifoldEdges: true,
  showBoundaryEdges: true,
  showIntersectingFaces: true,
  panMode: false,
  thicknessCheckMode: false,
  lastThicknessResult: null as { point: [number, number, number]; thickness: number } | null,
  resetCamera: false,
}

export const useStore = create<StoreState>((set) => ({
  ...initialState,

  setFileName: (name) => set({ fileName: name }),
  setMeshData: (data) => set({ meshData: data }),
  setMeshUrl: (url) => set({ meshUrl: url }),
  setIsLoading: (loading) => set({ isLoading: loading }),
  setTechnology: (tech) => set({ technology: tech }),
  setMaterial: (mat) => set({ material: mat }),
  setAnalysisResults: (results) => set({ analysisResults: results }),
  setViewMode: (mode) => set({ viewMode: mode }),
  setProjectionMode: (mode) => set({ projectionMode: mode }),
  setAnalysisOverlay: (overlay) => set({ analysisOverlay: overlay }),
  setMeasurementActive: (active) => set({ measurementActive: active }),
  addMeasurementPoint: (point) => set((state) => ({
    measurementPoints: [...state.measurementPoints.slice(-1), point]
  })),
  clearMeasurementPoints: () => set({ measurementPoints: [] }),
  setShowManifoldEdges: (show) => set({ showManifoldEdges: show }),
  setShowBoundaryEdges: (show) => set({ showBoundaryEdges: show }),
  setShowIntersectingFaces: (show) => set({ showIntersectingFaces: show }),
  setPanMode: (active) => set({ panMode: active }),
  setThicknessCheckMode: (active) => set({ thicknessCheckMode: active, lastThicknessResult: null }),
  setLastThicknessResult: (result) => set({ lastThicknessResult: result }),
  triggerResetCamera: () => set((state) => ({ resetCamera: !state.resetCamera })),
  reset: () => set(initialState),
}))
