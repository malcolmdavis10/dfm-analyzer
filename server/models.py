"""
Pydantic models for DFM Analyzer API
"""

from pydantic import BaseModel
from typing import List, Optional, Tuple
from enum import Enum


class IssueType(str, Enum):
    ERROR = "error"
    WARNING = "warning"


class AnalysisIssue(BaseModel):
    """A single manufacturability issue"""
    type: IssueType
    location: Tuple[float, float, float]
    value: float
    message: str
    face_indices: Optional[List[int]] = None


class ThinWallsResult(BaseModel):
    """Wall thickness analysis results"""
    passed: bool
    issues: List[AnalysisIssue] = []
    min_thickness: Optional[float] = None
    max_thickness: Optional[float] = None
    avg_thickness: Optional[float] = None


class IntricateDetailsResult(BaseModel):
    """Small feature detection results"""
    passed: bool
    issues: List[AnalysisIssue] = []
    min_feature_size: Optional[float] = None


class MeshIntegrityResult(BaseModel):
    """Mesh integrity check results"""
    passed: bool
    is_watertight: bool = True
    non_manifold_edges: int = 0
    boundary_edges: int = 0
    intersecting_faces: int = 0
    non_manifold_edge_locations: List[Tuple[float, float, float]] = []
    boundary_edge_locations: List[Tuple[float, float, float]] = []
    intersecting_face_locations: List[Tuple[float, float, float]] = []


class AnalysisResults(BaseModel):
    """Complete analysis results"""
    thin_walls: ThinWallsResult
    intricate_details: IntricateDetailsResult
    mesh_integrity: MeshIntegrityResult
    bounding_box: Tuple[Tuple[float, float, float], Tuple[float, float, float]]
    volume: float
    surface_area: float


class TechnologyRules(BaseModel):
    """Manufacturability rules for a technology"""
    min_wall_thickness: float
    recommended_wall_thickness: float
    min_feature_size: float
    min_hole_diameter: float
    min_escape_hole: float
    max_overhang_angle: float
    supports_required: bool


class AnalysisRequest(BaseModel):
    """Request to analyze with specific technology"""
    technology: str = "MJF"
    material: Optional[str] = None


class AnalysisResponse(BaseModel):
    """API response for analysis"""
    success: bool
    filename: str
    analysis: AnalysisResults
    mesh: dict
