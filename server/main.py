"""
DFM Analyzer Backend
3D Printing Manufacturability Analysis Engine

Analyzes STL/STEP files for manufacturability issues:
- Wall thickness analysis
- Intricate details detection
- Mesh integrity checks (manifold, watertight, etc.)
"""

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import tempfile
import os
from typing import Optional

from analyzers import MeshAnalyzer
from models import AnalysisRequest, AnalysisResponse, TechnologyRules

app = FastAPI(
    title="DFM Analyzer API",
    description="3D Printing Design for Manufacturing Analysis",
    version="1.0.0"
)

# CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Technology rules database
TECHNOLOGY_RULES = {
    "MJF": TechnologyRules(
        min_wall_thickness=0.5,
        recommended_wall_thickness=1.5,
        min_feature_size=0.25,
        min_hole_diameter=1.5,
        min_escape_hole=4.0,
        max_overhang_angle=90,
        supports_required=False,
    ),
    "FDM": TechnologyRules(
        min_wall_thickness=0.8,
        recommended_wall_thickness=1.6,
        min_feature_size=0.4,
        min_hole_diameter=2.0,
        min_escape_hole=0.0,
        max_overhang_angle=45,
        supports_required=True,
    ),
    "SLA": TechnologyRules(
        min_wall_thickness=0.4,
        recommended_wall_thickness=1.0,
        min_feature_size=0.15,
        min_hole_diameter=0.5,
        min_escape_hole=3.0,
        max_overhang_angle=30,
        supports_required=True,
    ),
    "SLM": TechnologyRules(
        min_wall_thickness=0.4,
        recommended_wall_thickness=1.0,
        min_feature_size=0.2,
        min_hole_diameter=0.5,
        min_escape_hole=5.0,
        max_overhang_angle=45,
        supports_required=True,
    ),
    "POLYJET": TechnologyRules(
        min_wall_thickness=0.6,
        recommended_wall_thickness=1.0,
        min_feature_size=0.1,
        min_hole_diameter=0.5,
        min_escape_hole=0.0,
        max_overhang_angle=45,
        supports_required=True,
    ),
}


@app.get("/")
async def root():
    return {"message": "DFM Analyzer API", "version": "1.0.0"}


@app.post("/api/upload")
async def upload_and_analyze(
    file: UploadFile = File(...),
    technology: str = "MJF"
):
    """
    Upload a CAD file (STL/STEP) and analyze for manufacturability issues.
    """
    # Validate file type
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ['.stl', '.step', '.stp']:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {ext}. Supported: .stl, .step, .stp"
        )

    # Get technology rules
    rules = TECHNOLOGY_RULES.get(technology, TECHNOLOGY_RULES["MJF"])

    # Save to temp file
    with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name

    try:
        # Analyze the mesh
        analyzer = MeshAnalyzer(tmp_path, rules)
        results = analyzer.analyze()

        # Get mesh data for visualization
        mesh_data = analyzer.get_mesh_data()

        return JSONResponse({
            "success": True,
            "filename": file.filename,
            "analysis": results.dict(),
            "mesh": mesh_data,
        })

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        # Cleanup temp file
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)


@app.post("/api/analyze")
async def analyze_with_rules(request: AnalysisRequest):
    """
    Re-analyze an already uploaded mesh with different technology rules.
    """
    rules = TECHNOLOGY_RULES.get(request.technology, TECHNOLOGY_RULES["MJF"])

    # This would re-run analysis with new thresholds
    # Implementation depends on how mesh data is cached

    return {"message": "Analysis with new rules", "technology": request.technology}


@app.get("/api/technologies")
async def get_technologies():
    """
    Get available technologies and their rules.
    """
    return {
        tech: rules.dict()
        for tech, rules in TECHNOLOGY_RULES.items()
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
