import { useStore } from '../store/useStore'
import { TECHNOLOGIES, getMaterialsForTechnology } from '../data/materials'

export default function PartSpecifications() {
  const { technology, setTechnology, material, setMaterial } = useStore()

  const materials = getMaterialsForTechnology(technology)

  return (
    <div className="w-[400px] bg-white border-r border-gray-200 overflow-y-auto">
      <div className="p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Part specifications</h2>

        {/* Quantity */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Quantity
          </label>
          <input
            type="number"
            defaultValue={1}
            min={1}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          />
        </div>

        {/* File units */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Select file units
          </label>
          <select className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent">
            <option>Millimeters</option>
            <option>Inches</option>
            <option>Centimeters</option>
          </select>
        </div>

        {/* Process */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Select Process
          </label>
          <select
            value={technology}
            onChange={(e) => {
              setTechnology(e.target.value)
              const newMaterials = getMaterialsForTechnology(e.target.value)
              if (newMaterials.length > 0) {
                setMaterial(newMaterials[0].name)
              }
            }}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          >
            {TECHNOLOGIES.map(tech => (
              <option key={tech.id} value={tech.id}>{tech.name}</option>
            ))}
          </select>
        </div>

        {/* Material */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Material
          </label>
          <select
            value={material}
            onChange={(e) => setMaterial(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          >
            {materials.map(mat => (
              <option key={mat.id} value={mat.name}>{mat.name}</option>
            ))}
          </select>
        </div>

        {/* Finish - Only show for MJF process */}
        {technology === 'MJF' && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Select finish
              <span className="ml-2 text-gray-400 text-xs">2 options available</span>
            </label>
            <select className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent">
              <option>As printed</option>
              <option>Dyed Black</option>
            </select>
          </div>
        )}
      </div>
    </div>
  )
}
