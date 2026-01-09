# DFM Analyzer

A 3D Printing Design for Manufacturing (DFM) analysis tool inspired by Hubs.com. Upload STL or STEP files and get instant feedback on manufacturability issues for various 3D printing technologies.

![DFM Analyzer Screenshot](docs/screenshot.png)

## Features

### Manufacturability Analysis
- **Wall Thickness Detection** - Identifies regions where walls are too thin for the selected printing technology
- **Intricate Details Detection** - Finds small features that may not print accurately
- **Mesh Integrity Checks** - Detects non-manifold edges, boundary edges, and self-intersecting faces

### 3D Viewer (Hubs-style)
- **Multiple View Modes**
  - Solid shaded view
  - X-ray/transparent view
  - Wireframe view
- **Projection Modes**
  - Perspective projection
  - Orthographic projection
- **Interactive Tools**
  - Measurement tool with distance display
  - Camera reset
  - Screenshot export
- **Analysis Overlays**
  - Heatmap visualization for wall thickness
  - Highlighted problem areas
  - Mesh integrity issue indicators

### Technology & Material Support
- **Polyjet** - Vero Black/White/Clear, Agilus, Multi-Material, Digital ABS
- **MJF** - HP PA 12, Nylon 12 GF
- **SLA** - Accura, Fig4, Carbon EPU/RPU/UMA
- **FDM** - PLA, ASA, PC-ABS, Onyx
- **MJP** - M2R-Tan, M2R-Clear
- **SLM** - Aluminum, Titanium, Magnesium
- **BMF** - HTL (micro-scale)
- **LMM** - 316L, 17-4 Stainless Steel

## Project Structure

```
dfm-analyzer/
├── package.json              # Frontend dependencies
├── vite.config.ts           # Vite configuration
├── tailwind.config.js       # Tailwind CSS config
├── tsconfig.json            # TypeScript config
├── index.html               # Entry HTML
├── src/
│   ├── main.tsx            # React entry point
│   ├── App.tsx             # Main application
│   ├── index.css           # Global styles
│   ├── components/
│   │   ├── DFMAnalysisModal.tsx    # Analysis modal (Hubs-style)
│   │   ├── Viewer3D.tsx            # Three.js 3D viewer
│   │   ├── ViewerToolbar.tsx       # View controls toolbar
│   │   ├── PartSpecifications.tsx  # Part config panel
│   │   └── MeshIntegrityToggles.tsx # Integrity toggles
│   ├── store/
│   │   └── useStore.ts     # Zustand state management
│   ├── data/
│   │   └── materials.ts    # Technology/material database
│   └── shaders/
│       └── heatmap.ts      # GLSL heatmap shaders
├── server/
│   ├── requirements.txt    # Python dependencies
│   ├── main.py            # FastAPI server
│   ├── analyzers.py       # Mesh analysis engine
│   └── models.py          # Pydantic models
└── README.md
```

## Quick Start

### Prerequisites
- Node.js 18+
- Python 3.10+
- npm or yarn

### Frontend Setup

```bash
cd dfm-analyzer

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will be available at `http://localhost:3000`

### Backend Setup

```bash
cd dfm-analyzer/server

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the API server
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`

## Usage

1. **Upload a File** - Drag and drop an STL or STEP file onto the upload area
2. **Select Technology** - Choose your 3D printing process (MJF, SLA, FDM, etc.)
3. **Select Material** - Pick a material compatible with the technology
4. **View DFM Analysis** - Click the "View DFM analysis" button
5. **Explore Results** - Click on analysis sections to see issue overlays on the 3D model

## Analysis Algorithms

### Wall Thickness Analysis
Uses ray-casting from surface sample points:
1. Sample ~5000 points on the mesh surface
2. Cast rays inward along inverted normals
3. Measure distance to opposite wall
4. Compare against technology-specific thresholds

### Intricate Details Detection
Uses KD-tree local density analysis:
1. Sample surface points
2. Build spatial index
3. Measure local point density
4. Identify regions with very small feature sizes

### Mesh Integrity
Checks mesh topology:
- **Non-manifold edges**: Edges shared by >2 faces
- **Boundary edges**: Edges with only 1 adjacent face
- **Watertightness**: Whether mesh is closed

## Technology Rules

| Technology | Min Wall | Min Feature | Supports Required |
|------------|----------|-------------|-------------------|
| MJF        | 0.5mm    | 0.25mm      | No                |
| SLA        | 0.4mm    | 0.15mm      | Yes               |
| FDM        | 0.8mm    | 0.40mm      | Yes               |
| SLM        | 0.4mm    | 0.20mm      | Yes               |
| Polyjet    | 0.6mm    | 0.10mm      | Yes               |

## API Endpoints

### POST /api/upload
Upload a file for analysis.

**Request:**
- `file`: STL or STEP file (multipart/form-data)
- `technology`: Technology ID (optional, default: "MJF")

**Response:**
```json
{
  "success": true,
  "filename": "part.stl",
  "analysis": {
    "thin_walls": { "passed": true, "issues": [] },
    "intricate_details": { "passed": true, "issues": [] },
    "mesh_integrity": { "passed": true, "non_manifold_edges": 0 }
  },
  "mesh": { "vertices": [...], "faces": [...], "normals": [...] }
}
```

### GET /api/technologies
Get available technologies and their rules.

## Dependencies

### Frontend
- React 18
- Three.js + @react-three/fiber
- @react-three/drei
- Zustand (state management)
- Tailwind CSS
- Lucide React (icons)

### Backend
- FastAPI
- trimesh
- numpy
- scipy

## License

Internal use only - Meta Reality Labs

## Contributing

1. Follow the established UI patterns from Hubs
2. Use the existing color coding for technologies/materials
3. Test with various STL files before submitting changes
