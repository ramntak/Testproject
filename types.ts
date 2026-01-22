

// System-Known Constants (Used for Validation Logic logic only)
export enum KnownCapitalHead {
  Land = 'Land',
  PlantMachinery = 'Plant & Machinery',
  Vehicles = 'Vehicles'
}

export enum KnownCapitalNature {
  Land = 'Land',
  PlantMachinery = 'PlantMachinery',
  Vehicle = 'Vehicle'
}

export enum KnownCapitalSubNature {
  HEMM = 'HEMM',
  Vehicle = 'Vehicle'
}

export enum CapitalPurpose {
  Initial = 'Initial',
  Existing = 'Existing',
  REC = 'REC'
}

// --- Project & Variant Enums ---
export enum MiningType {
    Opencast = 'Opencast',
    Underground = 'Underground',
    Mixed = 'Mixed'
}

export enum ProjectType {
    Greenfield = 'Greenfield',
    Brownfield = 'Brownfield'
}

export enum VariantType {
    Departmental = 'Departmental',
    Outsourcing = 'Outsourcing',
    MDO = 'MDO',
    RGS = 'RGS'
}

// --- Project & Variant Interfaces ---
export interface ProjectScalers {
    uuid: string;
    internalJobNo: string;
    sapWbsCode: string;
    projectDisplayName: string;
    miningType: MiningType;
    targetOutput: number; // MTPA
    constructionYear: number; // Construction Period End Year
    targetYear: number; // Peak Capacity / Target Production Year
    projectType: ProjectType;
    projectLife: number; // Years
    modelVectorLife: number; // Calculated: min(25, projectLife)
    discountRate: number; // %
    corporateTaxRate: number; // %
}

export interface VariantScalers {
    variantName: string;
    variantNo: string; // Added field
    variantType: VariantType;
    debtEquityRatio: string; // e.g., "70:30"
    residualValueRate: number; // %
    inflationBase: string; // CRUD/Config placeholder
    capacityUtilisationParams: string; // Placeholder for complex object/string
    
    // Other Config
    equityDiscountRate: number; // %
    loanRepaymentParams: string;
    workingCapitalInterestParams: string;
    fixedCostOpexPercent: number; // %
    normsParameterConfig: string;
    
    // HEMM Specifics
    floatEnginePercent: number; // %
}

export interface YearValue {
  year: number;
  amount: number; // Total Consolidated Amount (Cost to Project / Outflow) - GST INCLUSIVE
  quantity?: number; // Added for Registry Items
  
  // Cost Breakdown (For Database Level Reporting)
  baseAmount?: number; 
  floatAmount?: number;
  contingencyAmount?: number;
  taxableAmount?: number; // Base + Float + Contingency
  gstAmount?: number;
}

// Based on user provided interface
export interface HEMMRegistryItem {
  id: string;
  code: string;
  type: 'HEMM' | 'LMV' | 'HMV';
  name: string;
  capacity: string;
  
  // Pricing
  basePrice: number;
  basePriceDate: string; // Date string
  gst: number; // Percent
  gstAmount: number; // Calculated
  totalUnitPrice: number; // Base + GST
  
  // Technical
  life: number; // Years
  fuelType: 'Diesel' | 'Electric';
  bhp: number;
  workingHours: number; // Annual
  fuelFactor: number; // Litres/hr or kWh/hr
  
  // Operational Flags & Contingency
  floatEnginesRequired: boolean;
  contingencyPercent: number;
  tyres: boolean; // Consumable tracking
  picks: boolean; // Consumable tracking
}

// --- NEW: Separate HEMM Planning Structures ---
export interface HemmPlanningData {
    planningHorizon?: number; // The horizon (years) for which this plan was last calculated
    initialQuantities: Record<number, number>; // User Input: Initial Phasing
    
    replacementMode: 'AUTO' | 'MANUAL';
    manualReplacements: Record<number, number>; // User Override
    
    populationMode: 'AUTO' | 'MANUAL';
    manualPopulation: Record<number, number>; // User Override
}

export interface HemmResults {
    population: Record<number, number>; // Final Population (Auto or Manual)
    initialAdditions: Record<number, number>; // Initial Only
    replacements: Record<number, number>; // Final Replacements (Auto or Manual)
    totalAdditions: Record<number, number>; // Initial + Replacements
    
    // Financial Vectors (Calculated)
    initialOutflow: Record<number, number>; // Cost of Initial Additions
    replacementOutflow: Record<number, number>; // Cost of Replacements
    totalOutflow: Record<number, number>; // Cost of Total Additions
}

export interface CapitalItem {
  id: string;
  name: string; // Added Manual Name / Particulars
  // DPR Grouping (Dynamic Strings)
  capitalHead: string; // Level 1 (UI: Capital Head Title)
  capitalSubHead: string; // Level 2 (UI: Capital Head)
  capitalGroup: string; // Level 3 (UI: Capital Sub-Head)
  capitalComponent?: string; // Level 4 (UI: Capital Group) - New

  // Technical Classification (Dynamic Strings)
  capitalNature: string;
  capitalSubNature: string; // Renamed from assetCategory
  operationType: string;

  // Lifecycle & Accounting
  capitalPurpose: CapitalPurpose;
  life: number; // Asset Life in Years
  depreciable: boolean;
  depreciateToMineLife?: boolean; // If true, asset life is capped by remaining project life
  replacementAllowed: boolean;
  replacementMode?: 'AUTO' | 'MANUAL'; // New: Manual override for Non-HEMM items
  inflationIndex?: string; // New: Link to Inflation Base

  // Registry Control
  registrySelectable: boolean;
  registrySnapshot?: HEMMRegistryItem; // The frozen snapshot of the registry item

  // Accounting
  costCentreId: string;
  gstRate: number;
  itcEligible: boolean;
  grossValue?: number; // Stores original cost for Existing assets

  // Documentation
  description: string;

  // State Management
  isLocked: boolean; // "Properties Frozen" state
  
  // Vectors (Only populated after freeze)
  amountVector: YearValue[]; // Primary (Initial) Capital Vector
  replacementVector?: YearValue[]; // Separated Replacement Capital Vector

  // Hierarchy
  parentId?: string; // If this is a replacement
  variantId?: string;
  
  // --- ADDITIVE MODULES (Independent of main amountVector) ---
  hemmPlanning?: HemmPlanningData; // Inputs
  hemmResults?: HemmResults; // Calculated Outputs
}

export interface CashFlowRow {
  label: string;
  values: Record<number, number>;
  isTotal?: boolean;
}

export interface SimulationConfig {
  iterations: number;
  seed: number;
  variableParam: string;
  variationRange: number;
}

export interface SimulationResult {
  meanNPV: number;
  p10NPV: number;
  p50NPV: number;
  p90NPV: number;
  probNegative: number;
  runs: number[];
}

// --- Configuration Types ---
export interface ConfigState {
  heads: string[];
  subHeads: Record<string, string[]>; // Head -> SubHead Map
  natures: string[];
  subNatures: Record<string, string[]>; // Nature -> SubNatures Map
  operations: string[];
  inflationIndexes: string[]; // New: List of available Inflation Bases
  plantMachineryHeads: string[]; // Heads to be used in A.3, A.3.1 reports
}

// --- Persistence Interfaces ---

// Represents the data stored within a single Variant
export interface SavedVariant {
    id: string;
    scalers: VariantScalers;
    capitalItems: CapitalItem[];
    registryItems: HEMMRegistryItem[];
    // We store config/structure per variant to allow divergence, 
    // or we could store it at Project level. Assuming Variant level for flexibility.
    structure: Record<string, string[]>; 
    config: ConfigState;
    
    // New: Inflation Specifications
    // Map of InflationIndexName -> Record<Year, RatePercent>
    inflationSpecs: Record<string, Record<number, number>>; 
}

// Represents the Project Container
export interface SavedProject {
    id: string;
    scalers: ProjectScalers;
    variants: SavedVariant[];
    lastModified: number;
}