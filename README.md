# ConvoMag AI — Magazine Manager & Interactive Reader

ConvoMag AI is a sophisticated full-stack publisher dashboard and interactive digital reader. It allows publishers to ingest standard magazines (via URLs or PDF uploads), enrich page layouts with interactive elements, synthesize high-fidelity podcast briefings via AI, set up custom branding, and provide readers with a highly responsive, modern digital reading experience with simulated printed page-turning effects.

## 🚀 Key Features & Status Report

### 1. Ingestion & Content Standardizer
* **Status**: **Fully Operational**
* Publishers can upload PDF publications directly or ingest them via web URLs.
* The system uses OCR and advanced Gemini layout parser models to cleanly split pages into structured Markdown and JSON trees.

### 2. Interactive Digital Reader (Shadow DOM Encapsulated)
* **Status**: **Fully Operational**
* The user interface renders inside a robust `shadowRoot` environment inside the host publisher's page. This completely isolates the interactive widgets and internal Tailwind CSS styling, enforcing a clean sandbox without style leaks.
* **Progress Bar with Markers**: Integrates an elegant, interactive progress track tracking reader page-swipes, showing active status markers and custom float-up tooltips.

### 3. Synthesis Voice Output (Text-to-Speech)
* **Status**: **Fully Operational (Dual Fallback Mode)**
* The briefing generation system uses Gemini to analyze publication assets and generate high-fidelity podcast scripts. 
* Audio synthesis is performed using OpenAI speech models when a valid API key is configured. If no API key is provided, the backend automatically switches to a silent fallback mode that stores simulated audio assets, allowing execution and testing without causing application errors.

### 4. Custom Domain Routing
* **Status**: **Fully Operational (Requires DNS Config)**
* Publishers can assign custom domains to personalize reader URLs (for example, `custom-domain.com/v/id`). While domain mapping, URL generation, and metadata management are fully implemented, serving content through an external custom domain requires proper DNS configuration and server routing.

### 5. Magazine Markdown Exporter
* **Status**: **Fully Operational**
* Added a download utility to the Magazine Manager sidebar, allowing publishers to export the entire parsed and standardized publication as a single, cleaned, formatted Markdown (`.md`) file with sequential section pagination.
