# Data Cleaning Simulation

An interactive 3D educational simulation that teaches data cleaning and wrangling techniques through a visual pipeline. Walk through 7 stages of cleaning a messy employee dataset, with real-time 3D animations, strategy selection, live data panels, and side-by-side code examples.

![Raw Dataset Scan](screenshots/02-raw-dataset-scanned.jpg)

## Table of Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Pipeline Stages](#pipeline-stages)
- [Usage Guide](#usage-guide)

## Features

- **7-Stage Data Cleaning Pipeline** -- From raw messy data to a fully clean dataset
- **3D Animated Visualization** -- Each data cell is a 3D block colored by its status (green = valid, red = missing/NULL, yellow = outlier, blue = imputed, purple = type issue)
- **Strategy Selection** -- Choose from multiple cleaning strategies per stage (Impute Mean, Impute Median, Forward Fill, Drop Rows)
- **Live Data Panel** -- Watch the dataset update in real time as the simulation runs
- **Changes Log** -- See exactly which rows and columns were modified at each stage
- **Code Viewer** -- View the Python (pandas) and SQL code for each operation
- **Multi-Table Support** -- Create and manage multiple tables independently
- **Spreadsheet Editor** -- Edit cell values directly in a spreadsheet-style interface
- **CSV Import** -- Import your own CSV files to clean
- **Clean Data Review** -- Review the final cleaned dataset with a close button to return
- **Light/Dark Mode** -- Toggle between light and dark themes
- **Speed Control** -- Run simulations at 0.5x, 1x, or 2x speed

## Screenshots

### Stage 1: The Raw Dataset
Displays the messy data and diagnoses all issues -- missing values, duplicates, outliers, and type errors.

![Raw Dataset](screenshots/01-raw-dataset.jpg)

After scanning, the 3D grid shows colored blocks representing data quality issues:

![Raw Dataset Scanned](screenshots/02-raw-dataset-scanned.jpg)

### Stage 2: Missing Values
Handles NULL/NaN entries with selectable strategies -- impute mean, impute median, forward fill, or drop rows.

![Missing Values](screenshots/03-missing-values.jpg)

### Stage 3: Duplicate Records
Detects and removes duplicate rows. Red strikethrough shows removed records.

![Duplicate Records](screenshots/04-duplicate-records.jpg)

### Stage 4: Outlier Detection
Finds statistical outliers using IQR (Interquartile Range) method and caps extreme values.

![Outlier Detection](screenshots/05-outlier-detection.jpg)

### Stage 5: Type Casting & Validation
Fixes invalid emails (set to NULL), standardizes date formats to YYYY-MM-DD, and corrects wrong types.

![Type Casting](screenshots/06-type-casting.jpg)

### Stage 6: Normalization & Standardization
Applies Min-Max normalization to scale numeric features (Salary, Rating) to the 0-1 range.

![Normalization](screenshots/07-normalization.jpg)

### Stage 7: Clean Dataset Ready
All green -- the data is clean! Final validation shows 13 clean rows, 0 issues.

![Clean Dataset](screenshots/08-clean-dataset.jpg)

### Pipeline Complete -- Review Clean Data
Review the fully cleaned dataset in a table view. Use the Close button to return to the 3D simulation.

![Pipeline Complete](screenshots/09-pipeline-complete.jpg)

## Tech Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| React | 19.3.1 | UI framework |
| TypeScript | 7.0.2 | Type safety |
| Vite | 8.4.0 | Build tool & dev server |
| Three.js | 0.187.0 | 3D rendering engine |
| React Three Fiber | 9.8.2 | React renderer for Three.js |
| Drei | 10.7.9 | Useful helpers for R3F |
| CSS | -- | Styling (no UI framework) |

## Getting Started

### Prerequisites

- **Node.js** 18 or higher
- **npm** (comes with Node.js)

### Step 1: Clone the Repository

```bash
git clone https://github.com/danialumer876/Data-Cleaning-Simulation.git
cd Data-Cleaning-Simulation
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Start the Development Server

```bash
npm run dev
```

The app will start at [http://localhost:5173](http://localhost:5173) (or the next available port).

### Step 4: Open in Browser

Navigate to the URL shown in the terminal. You'll see the Data Cleaning Clinic with Stage 1 ready.

### Production Build

To create an optimized production build:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

## Project Structure

```
src/
  App.tsx                   # Main app -- state management, pipeline logic, stage routing
  App.css                   # All styles (sidebar, HUD, modals, panels, editor, themes)
  main.tsx                  # React entry point
  data/
    dataset.ts              # DataRow type, messy dataset, cleaning functions
                            #   (imputeMean, imputeMedian, forwardFill, dropRows,
                            #    removeDuplicates, capOutliers, fixTypes, applyMinMax)
    chapters.ts             # Stage metadata (titles, descriptions, code snippets)
  components/
    SimCanvas.tsx            # Three.js 3D canvas -- renders data blocks with animations
    HUD.tsx                  # Heads-up display: stage info, stats, controls, code viewer
    Sidebar.tsx              # Left sidebar with stage navigation and progress bar
    LiveDataPanel.tsx        # Right-side panel showing live data during simulation
    CleanDataView.tsx        # Final clean data review table with Close button
    DataEditor.tsx           # Spreadsheet-style cell editor with CSV import
    TableTabs.tsx            # Multi-table tab bar with add/rename/delete
    CodeSnippet.tsx          # Syntax-highlighted code display component
screenshots/                # Feature screenshots for documentation
```

## Pipeline Stages

| # | Stage | What It Does | Visual |
|---|-------|-------------|--------|
| 1 | **The Raw Dataset** | Scans and diagnoses all issues in the messy data | Red/yellow/purple blocks = problems |
| 2 | **Missing Values** | 4 strategies: Impute Mean, Impute Median, Forward Fill, Drop Rows | Red blocks turn blue (imputed) |
| 3 | **Duplicate Records** | Detects and removes repeated rows | Red strikethrough = removed |
| 4 | **Outlier Detection** | IQR method caps extreme statistical values | Blue blocks = capped values |
| 5 | **Type Casting & Validation** | Fixes invalid emails, standardizes dates | Purple blocks get fixed |
| 6 | **Normalization** | Min-Max scaling to 0-1 range for numeric columns | Bars resize proportionally |
| 7 | **Clean Dataset Ready** | Final review -- all stages applied | All green = clean data |

## Usage Guide

1. **Start the simulation** -- Click "Run Simulation" on Stage 1 to scan the raw data
2. **Watch the 3D animation** -- Colored blocks appear showing data quality issues
3. **Advance stages** -- After a stage completes, click "Next Stage" to continue
4. **Choose a strategy** -- Stage 2 (Missing Values) lets you pick a cleaning strategy
5. **View the changes** -- The Changes panel shows exactly what was modified
6. **View code** -- Click "View Code" to see the pandas/SQL equivalent
7. **Adjust speed** -- Use 0.5x / 1x / 2x buttons to control animation speed
8. **Edit data** -- Click "Edit Data" to modify values in a spreadsheet editor
9. **Import CSV** -- Use the editor to import your own CSV data
10. **Add tables** -- Click "+ New Table" to create additional datasets
11. **Review results** -- On Stage 7, click "Review Clean Data" to see the final table
12. **Close review** -- Click "Close" to return to the 3D simulation view
