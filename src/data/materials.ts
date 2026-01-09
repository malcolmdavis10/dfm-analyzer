// Technology and Material Database
// Color codes match your internal system
// Visual properties based on real-world appearance of printed parts

export interface Technology {
  id: string
  name: string
  color: string
  description: string
}

// Visual properties for realistic 3D rendering
export interface MaterialVisualProperties {
  baseColor: string           // Hex color of the material
  roughness: number           // 0 = glossy/mirror, 1 = matte/rough
  metalness: number           // 0 = plastic/resin, 1 = metal
  opacity: number             // 0 = transparent, 1 = opaque
  transparent: boolean        // Enable transparency rendering
  emissive?: string           // Glow color (optional)
  emissiveIntensity?: number  // Glow strength
  envMapIntensity?: number    // Environment reflection strength
  clearcoat?: number          // Clear coat layer (0-1)
  clearcoatRoughness?: number // Clear coat roughness
}

export interface Material {
  id: string
  name: string
  technologyId: string
  color: string
  isOutsourced: boolean
  leadTimeNotes: string
  rules: ManufacturabilityRules
  visual: MaterialVisualProperties  // Realistic visual properties
}

export interface ManufacturabilityRules {
  minWallThickness: number
  recommendedWallThickness: number
  minFeatureSize: number
  minHoleDiameter: number
  minEscapeHole: number
  maxOverhangAngle: number
  maxUnsupportedSpan: number
  minEmbossHeight: number
  minEngraveDepth: number
  minClearance: number
  supportsRequired: boolean
}

export const TECHNOLOGIES: Technology[] = [
  { id: 'POLYJET', name: 'Polyjet', color: '#00CED1', description: 'Multi-material, high detail' },
  { id: 'MJF', name: 'MJF', color: '#FF69B4', description: 'HP Multi Jet Fusion' },
  { id: 'SLA', name: 'SLA', color: '#228B22', description: 'Stereolithography' },
  { id: 'MJP', name: 'MJP', color: '#4169E1', description: 'MultiJet Printing' },
  { id: 'FDM', name: 'FDM', color: '#1E90FF', description: 'Fused Deposition Modeling' },
  { id: 'SLM', name: 'SLM', color: '#9370DB', description: 'Selective Laser Melting (Metals)' },
  { id: 'BMF', name: 'BMF', color: '#FFA500', description: 'Boston Micro Fabrication' },
  { id: 'LMM', name: 'LMM', color: '#FFD700', description: 'Lithography-based Metal Manufacturing' },
]

// Default rules by technology
const POLYJET_RULES: ManufacturabilityRules = {
  minWallThickness: 0.6,
  recommendedWallThickness: 1.0,
  minFeatureSize: 0.1,
  minHoleDiameter: 0.5,
  minEscapeHole: 0.0,
  maxOverhangAngle: 45,
  maxUnsupportedSpan: 5.0,
  minEmbossHeight: 0.1,
  minEngraveDepth: 0.2,
  minClearance: 0.2,
  supportsRequired: true,
}

const MJF_RULES: ManufacturabilityRules = {
  minWallThickness: 0.5,
  recommendedWallThickness: 1.5,
  minFeatureSize: 0.25,
  minHoleDiameter: 1.5,
  minEscapeHole: 4.0,
  maxOverhangAngle: 90,
  maxUnsupportedSpan: 50.0,
  minEmbossHeight: 0.5,
  minEngraveDepth: 0.5,
  minClearance: 0.5,
  supportsRequired: false,
}

const SLA_RULES: ManufacturabilityRules = {
  minWallThickness: 0.4,
  recommendedWallThickness: 1.0,
  minFeatureSize: 0.15,
  minHoleDiameter: 0.5,
  minEscapeHole: 3.0,
  maxOverhangAngle: 30,
  maxUnsupportedSpan: 3.0,
  minEmbossHeight: 0.1,
  minEngraveDepth: 0.15,
  minClearance: 0.3,
  supportsRequired: true,
}

const MJP_RULES: ManufacturabilityRules = {
  minWallThickness: 0.5,
  recommendedWallThickness: 1.0,
  minFeatureSize: 0.1,
  minHoleDiameter: 0.5,
  minEscapeHole: 0.0,
  maxOverhangAngle: 45,
  maxUnsupportedSpan: 5.0,
  minEmbossHeight: 0.1,
  minEngraveDepth: 0.15,
  minClearance: 0.2,
  supportsRequired: true,
}

const FDM_RULES: ManufacturabilityRules = {
  minWallThickness: 0.8,
  recommendedWallThickness: 1.6,
  minFeatureSize: 0.4,
  minHoleDiameter: 2.0,
  minEscapeHole: 0.0,
  maxOverhangAngle: 45,
  maxUnsupportedSpan: 10.0,
  minEmbossHeight: 0.3,
  minEngraveDepth: 0.4,
  minClearance: 0.4,
  supportsRequired: true,
}

const SLM_RULES: ManufacturabilityRules = {
  minWallThickness: 0.4,
  recommendedWallThickness: 1.0,
  minFeatureSize: 0.2,
  minHoleDiameter: 0.5,
  minEscapeHole: 5.0,
  maxOverhangAngle: 45,
  maxUnsupportedSpan: 2.0,
  minEmbossHeight: 0.2,
  minEngraveDepth: 0.2,
  minClearance: 0.5,
  supportsRequired: true,
}

const BMF_RULES: ManufacturabilityRules = {
  minWallThickness: 0.020,
  recommendedWallThickness: 0.050,
  minFeatureSize: 0.010,
  minHoleDiameter: 0.050,
  minEscapeHole: 0.0,
  maxOverhangAngle: 30,
  maxUnsupportedSpan: 0.5,
  minEmbossHeight: 0.010,
  minEngraveDepth: 0.015,
  minClearance: 0.020,
  supportsRequired: true,
}

const LMM_RULES: ManufacturabilityRules = {
  minWallThickness: 0.3,
  recommendedWallThickness: 0.8,
  minFeatureSize: 0.15,
  minHoleDiameter: 0.5,
  minEscapeHole: 2.0,
  maxOverhangAngle: 40,
  maxUnsupportedSpan: 3.0,
  minEmbossHeight: 0.15,
  minEngraveDepth: 0.2,
  minClearance: 0.3,
  supportsRequired: true,
}

export const MATERIALS: Material[] = [
  // POLYJET Materials - Smooth, glossy photopolymer parts
  {
    id: 'vero_black', name: 'Vero Black', technologyId: 'POLYJET', color: '#00CED1',
    isOutsourced: false, leadTimeNotes: '', rules: POLYJET_RULES,
    visual: { baseColor: '#1a1a1a', roughness: 0.3, metalness: 0, opacity: 1, transparent: false, clearcoat: 0.5, clearcoatRoughness: 0.1 }
  },
  {
    id: 'vero_white', name: 'Vero White', technologyId: 'POLYJET', color: '#00CED1',
    isOutsourced: false, leadTimeNotes: '', rules: POLYJET_RULES,
    visual: { baseColor: '#f5f5f5', roughness: 0.3, metalness: 0, opacity: 1, transparent: false, clearcoat: 0.5, clearcoatRoughness: 0.1 }
  },
  {
    id: 'vero_clear', name: 'Vero Clear', technologyId: 'POLYJET', color: '#00CED1',
    isOutsourced: false, leadTimeNotes: '', rules: POLYJET_RULES,
    visual: { baseColor: '#e8f4f8', roughness: 0.1, metalness: 0, opacity: 0.4, transparent: true, clearcoat: 1, clearcoatRoughness: 0.05 }
  },
  {
    id: 'agilus_black', name: 'Agilus Black | Elastomer', technologyId: 'POLYJET', color: '#00CED1',
    isOutsourced: false, leadTimeNotes: '', rules: { ...POLYJET_RULES, minWallThickness: 0.8 },
    visual: { baseColor: '#2d2d2d', roughness: 0.7, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'multi_material', name: 'Multi-Material', technologyId: 'POLYJET', color: '#00CED1',
    isOutsourced: false, leadTimeNotes: '', rules: POLYJET_RULES,
    visual: { baseColor: '#808080', roughness: 0.35, metalness: 0, opacity: 1, transparent: false, clearcoat: 0.3 }
  },
  {
    id: 'digital_abs_plus', name: 'Digital ABS Plus', technologyId: 'POLYJET', color: '#00CED1',
    isOutsourced: true, leadTimeNotes: '', rules: POLYJET_RULES,
    visual: { baseColor: '#d4c4a8', roughness: 0.4, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'vero_full_color', name: 'Vero Full Color', technologyId: 'POLYJET', color: '#00CED1',
    isOutsourced: false, leadTimeNotes: 'Limited capacity', rules: POLYJET_RULES,
    visual: { baseColor: '#e0e0e0', roughness: 0.25, metalness: 0, opacity: 1, transparent: false, clearcoat: 0.6, clearcoatRoughness: 0.1 }
  },

  // MJF Materials - Matte, slightly grainy nylon texture, characteristic gray/black
  {
    id: 'nylon_12_hp_pa12', name: 'HP PA 12', technologyId: 'MJF', color: '#FF69B4',
    isOutsourced: false, leadTimeNotes: '', rules: MJF_RULES,
    visual: { baseColor: '#4a4a4a', roughness: 0.85, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'nylon_12_gf_formlabs', name: 'Nylon 12 GF (Formlabs SLS)', technologyId: 'MJF', color: '#FF69B4',
    isOutsourced: false, leadTimeNotes: '', rules: MJF_RULES,
    visual: { baseColor: '#5c5c5c', roughness: 0.9, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'nylon_12_gf_hp', name: 'Nylon 12 GF (HP PA12+ GF)', technologyId: 'MJF', color: '#FF69B4',
    isOutsourced: false, leadTimeNotes: '', rules: MJF_RULES,
    visual: { baseColor: '#5a5a5a', roughness: 0.88, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'lubrizol_tpu', name: 'Lubrizol TPU', technologyId: 'MJF', color: '#FF69B4',
    isOutsourced: true, leadTimeNotes: '', rules: { ...MJF_RULES, minWallThickness: 1.0 },
    visual: { baseColor: '#3d3d3d', roughness: 0.75, metalness: 0, opacity: 1, transparent: false }
  },

  // SLA Materials - Smooth resin finish, various colors
  {
    id: 'accura_7820_black', name: 'Accura 7820 Black', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: '', rules: SLA_RULES,
    visual: { baseColor: '#1c1c1c', roughness: 0.25, metalness: 0, opacity: 1, transparent: false, clearcoat: 0.4 }
  },
  {
    id: 'accura_clearvue', name: 'Accura Clearvue | Translucent', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: '', rules: SLA_RULES,
    visual: { baseColor: '#f0f8ff', roughness: 0.05, metalness: 0, opacity: 0.3, transparent: true, clearcoat: 1, clearcoatRoughness: 0.02 }
  },
  {
    id: 'fig4_pro_blk_10', name: 'Fig4 PRO-BLK-10', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: '', rules: SLA_RULES,
    visual: { baseColor: '#1a1a1a', roughness: 0.3, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'fig4_rigid_white', name: 'Fig4 RIGID-WHITE', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: '', rules: SLA_RULES,
    visual: { baseColor: '#f8f8f8', roughness: 0.35, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'fig4_hi_temp_300_amb', name: 'Fig4 HI TEMP 300-AMB', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: '', rules: SLA_RULES,
    visual: { baseColor: '#d4a574', roughness: 0.4, metalness: 0, opacity: 0.85, transparent: true }
  },
  {
    id: 'fig4_rigid_140c_black', name: 'Fig4 Rigid 140C Black', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: '', rules: SLA_RULES,
    visual: { baseColor: '#1e1e1e', roughness: 0.3, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'fig4_flex_blk_20', name: 'Fig4 FLEX-BLK 20', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: '', rules: SLA_RULES,
    visual: { baseColor: '#2a2a2a', roughness: 0.6, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'fig4_rubber_65a', name: 'Fig4 RUBBER-65A', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: '', rules: SLA_RULES,
    visual: { baseColor: '#333333', roughness: 0.7, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'fig4_tough_grey', name: 'Fig 4 TOUGH-GREY', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: '', rules: SLA_RULES,
    visual: { baseColor: '#6b6b6b', roughness: 0.4, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'carbon_epu_46_80a', name: 'Carbon EPU 46 - 80A', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: '', rules: SLA_RULES,
    visual: { baseColor: '#2c2c2c', roughness: 0.65, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'carbon_epu_46_71a', name: 'Carbon EPU 46 - 71A', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: '', rules: SLA_RULES,
    visual: { baseColor: '#303030', roughness: 0.6, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'carbon_epu_46_59a', name: 'Carbon EPU 46 - 59A', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: '', rules: SLA_RULES,
    visual: { baseColor: '#363636', roughness: 0.55, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'carbon_epx_82', name: 'Carbon EPX 82', technologyId: 'SLA', color: '#228B22',
    isOutsourced: true, leadTimeNotes: '', rules: SLA_RULES,
    visual: { baseColor: '#282828', roughness: 0.35, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'carbon_rpu_70', name: 'Carbon RPU 70', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: 'Added lead time', rules: SLA_RULES,
    visual: { baseColor: '#f5f5f5', roughness: 0.3, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'carbon_rpu_130', name: 'Carbon RPU 130', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: 'Added lead time', rules: SLA_RULES,
    visual: { baseColor: '#e8e8e8', roughness: 0.35, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'carbon_epu_40', name: 'Carbon EPU 40', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: 'Added lead time', rules: SLA_RULES,
    visual: { baseColor: '#1e1e1e', roughness: 0.5, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'carbon_uma_90', name: 'Carbon UMA 90', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: '', rules: SLA_RULES,
    visual: { baseColor: '#f0f0f0', roughness: 0.25, metalness: 0, opacity: 1, transparent: false, clearcoat: 0.3 }
  },
  {
    id: 'carbon_sil_30', name: 'Carbon SIL 30', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: 'Added lead time', rules: SLA_RULES,
    visual: { baseColor: '#e0e0e0', roughness: 0.5, metalness: 0, opacity: 0.9, transparent: true }
  },
  {
    id: 'carbon_loctite_ind_147', name: 'Carbon Loctite IND 147', technologyId: 'SLA', color: '#228B22',
    isOutsourced: false, leadTimeNotes: '', rules: SLA_RULES,
    visual: { baseColor: '#3a3a3a', roughness: 0.35, metalness: 0, opacity: 1, transparent: false }
  },

  // FDM Materials - Visible layer lines, matte plastic finish
  {
    id: 'pla_matte_black', name: 'PLA Matte (Black)', technologyId: 'FDM', color: '#1E90FF',
    isOutsourced: false, leadTimeNotes: '', rules: FDM_RULES,
    visual: { baseColor: '#1a1a1a', roughness: 0.8, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'stratasys_asa_black', name: 'Stratasys ASA (Black)', technologyId: 'FDM', color: '#1E90FF',
    isOutsourced: false, leadTimeNotes: '', rules: FDM_RULES,
    visual: { baseColor: '#222222', roughness: 0.7, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'stratasys_pc_abs_black', name: 'Stratasys PC-ABS (Black)', technologyId: 'FDM', color: '#1E90FF',
    isOutsourced: false, leadTimeNotes: '', rules: FDM_RULES,
    visual: { baseColor: '#1c1c1c', roughness: 0.65, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'stratasys_pc_white', name: 'Stratasys PC (White)', technologyId: 'FDM', color: '#1E90FF',
    isOutsourced: true, leadTimeNotes: '', rules: FDM_RULES,
    visual: { baseColor: '#f0f0f0', roughness: 0.6, metalness: 0, opacity: 0.95, transparent: true }
  },
  {
    id: 'markforged_onyx', name: 'Markforged Onyx', technologyId: 'FDM', color: '#1E90FF',
    isOutsourced: true, leadTimeNotes: '', rules: { ...FDM_RULES, minWallThickness: 1.0 },
    visual: { baseColor: '#1a1a1a', roughness: 0.5, metalness: 0.1, opacity: 1, transparent: false }
  },
  {
    id: 'ht_250', name: 'HT-250', technologyId: 'FDM', color: '#1E90FF',
    isOutsourced: false, leadTimeNotes: '', rules: FDM_RULES,
    visual: { baseColor: '#8b7355', roughness: 0.7, metalness: 0, opacity: 1, transparent: false }
  },

  // MJP Materials - Wax-like, smooth finish
  {
    id: 'm2r_tan', name: 'M2R-Tan', technologyId: 'MJP', color: '#4169E1',
    isOutsourced: false, leadTimeNotes: '', rules: MJP_RULES,
    visual: { baseColor: '#d4a574', roughness: 0.4, metalness: 0, opacity: 1, transparent: false }
  },
  {
    id: 'm2r_clear', name: 'M2R-Clear', technologyId: 'MJP', color: '#4169E1',
    isOutsourced: false, leadTimeNotes: '', rules: MJP_RULES,
    visual: { baseColor: '#f5f5f5', roughness: 0.15, metalness: 0, opacity: 0.5, transparent: true, clearcoat: 0.8 }
  },

  // SLM Materials (Metals) - Metallic finish, characteristic of each alloy
  {
    id: 'aluminum_alsi10mg', name: 'Aluminum (AlSi10Mg)', technologyId: 'SLM', color: '#9370DB',
    isOutsourced: false, leadTimeNotes: '', rules: SLM_RULES,
    visual: { baseColor: '#a8a8a8', roughness: 0.4, metalness: 1, opacity: 1, transparent: false, envMapIntensity: 1.5 }
  },
  {
    id: 'titanium_ti6al4v', name: 'Titanium (Ti6Al4V)', technologyId: 'SLM', color: '#9370DB',
    isOutsourced: false, leadTimeNotes: '', rules: { ...SLM_RULES, minWallThickness: 0.5, maxOverhangAngle: 40 },
    visual: { baseColor: '#878681', roughness: 0.35, metalness: 1, opacity: 1, transparent: false, envMapIntensity: 1.2 }
  },
  {
    id: 'magnesium_we43', name: 'Magnesium (WE43)', technologyId: 'SLM', color: '#9370DB',
    isOutsourced: false, leadTimeNotes: '', rules: SLM_RULES,
    visual: { baseColor: '#c0c0c0', roughness: 0.45, metalness: 1, opacity: 1, transparent: false, envMapIntensity: 1.3 }
  },

  // BMF Materials (Micro) - High-precision resin, translucent appearance
  {
    id: 'htl', name: 'HTL', technologyId: 'BMF', color: '#FFA500',
    isOutsourced: false, leadTimeNotes: '', rules: BMF_RULES,
    visual: { baseColor: '#e8d4a0', roughness: 0.25, metalness: 0, opacity: 0.85, transparent: true, clearcoat: 0.5 }
  },

  // LMM Materials (Metal/Ceramic) - High-precision metal finish
  {
    id: '316l_stainless', name: '316L - Stainless Steel', technologyId: 'LMM', color: '#FFD700',
    isOutsourced: false, leadTimeNotes: '', rules: LMM_RULES,
    visual: { baseColor: '#8c8c8c', roughness: 0.3, metalness: 1, opacity: 1, transparent: false, envMapIntensity: 1.8, clearcoat: 0.3 }
  },
  {
    id: '17_4_stainless', name: '17-4 - Stainless Steel', technologyId: 'LMM', color: '#FFD700',
    isOutsourced: false, leadTimeNotes: '', rules: LMM_RULES,
    visual: { baseColor: '#909090', roughness: 0.35, metalness: 1, opacity: 1, transparent: false, envMapIntensity: 1.6, clearcoat: 0.2 }
  },
]

export function getMaterialsForTechnology(technologyId: string): Material[] {
  return MATERIALS.filter(m => m.technologyId === technologyId)
}

export function getMaterialById(id: string): Material | undefined {
  return MATERIALS.find(m => m.id === id)
}

export function getMaterialByName(name: string): Material | undefined {
  return MATERIALS.find(m => m.name === name)
}

export function getTechnologyById(id: string): Technology | undefined {
  return TECHNOLOGIES.find(t => t.id === id)
}

export function getRulesForMaterial(materialName: string): ManufacturabilityRules | undefined {
  const material = getMaterialByName(materialName)
  return material?.rules
}
