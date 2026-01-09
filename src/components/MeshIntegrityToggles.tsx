import { useStore } from '../store/useStore'

export default function MeshIntegrityToggles() {
  const {
    showManifoldEdges,
    setShowManifoldEdges,
    showBoundaryEdges,
    setShowBoundaryEdges,
    showIntersectingFaces,
    setShowIntersectingFaces,
  } = useStore()

  return (
    <div className="absolute bottom-20 left-1/2 -translate-x-1/2 flex items-center gap-4 px-4 py-2 bg-gray-900/90 rounded-lg">
      {/* Manifold edges */}
      <label className="flex items-center gap-2 cursor-pointer">
        <span className="w-2 h-2 rounded-full bg-orange-500" />
        <span className="text-white text-sm">Manifold edges</span>
        <div className="relative">
          <input
            type="checkbox"
            checked={showManifoldEdges}
            onChange={(e) => setShowManifoldEdges(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-10 h-5 bg-gray-600 rounded-full peer peer-checked:bg-teal-500 transition-colors" />
          <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full peer-checked:translate-x-5 transition-transform" />
        </div>
      </label>

      {/* Boundary edges */}
      <label className="flex items-center gap-2 cursor-pointer">
        <span className="w-2 h-2 rounded-full bg-red-500" />
        <span className="text-white text-sm">Boundary edges</span>
        <div className="relative">
          <input
            type="checkbox"
            checked={showBoundaryEdges}
            onChange={(e) => setShowBoundaryEdges(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-10 h-5 bg-gray-600 rounded-full peer peer-checked:bg-teal-500 transition-colors" />
          <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full peer-checked:translate-x-5 transition-transform" />
        </div>
      </label>

      {/* Intersecting faces */}
      <label className="flex items-center gap-2 cursor-pointer">
        <span className="w-2 h-2 rounded-full bg-red-500" />
        <span className="text-white text-sm">Intersecting faces</span>
        <div className="relative">
          <input
            type="checkbox"
            checked={showIntersectingFaces}
            onChange={(e) => setShowIntersectingFaces(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-10 h-5 bg-gray-600 rounded-full peer peer-checked:bg-teal-500 transition-colors" />
          <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full peer-checked:translate-x-5 transition-transform" />
        </div>
      </label>
    </div>
  )
}
