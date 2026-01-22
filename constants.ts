

import { CapitalPurpose, HEMMRegistryItem } from "./types";

export const PROJECT_START_YEAR = 1;
export const PROJECT_END_YEAR = 40; // Increased to support longer mine lives
export const DISCOUNT_RATE = 0.10; // 10%

// Initial Defaults for the Configuration
export const DEFAULT_HEADS = [
  'Land',
  'Building',
  'Plant & Machinery',
  'Furniture & Fittings',
  'Railway Siding',
  'Vehicles',
  'Prospecting & Boring',
  'Development of Mines',
  'Washery',
  'Revenue Expenditure Capitalized',
  'Other'
];

export const DEFAULT_PLANT_MACHINERY_HEADS = [
    'Plant & Machinery'
    
];

// Changed from Array to Map for Dependency
export const DEFAULT_HEAD_MAP: Record<string, string[]> = {
  'Land': ['Free Hold Land', 'Lease Hold Land', 'R&R'],
  'Building': ['Service Building', 'Residential Building', 'Other'],
  'Plant & Machinery': ['HEMM', 'Other Than HEMM'],
  'Furniture & Fittings': ['General'],
  'Railway Siding': ['General'],
  'Vehicles': ['General'],
  'Development of Mines': ['Capital Outlays in Mines','Roads & Culverts', 'Water Supply & Sewerage', 'PR/EMP Preparation Cost', 'Scietific Research & CER'],
  'Washery': ['Civil Works', 'Plant & Equipment', 'Electricals'],
  'Other': ['General', 'Contingency']
};

export const DEFAULT_SUB_HEADS: string[] = []; // Deprecated, keeping empty for type safety if needed temporarily

export const DEFAULT_NATURES = [
  'Land',
  'Civil',
  'PlantMachinery',
  'Furniture',
  'Vehicle',
  'Development'
];

// Changed from Array to Map for Dependency
export const DEFAULT_NATURE_MAP: Record<string, string[]> = {
  'Land': ['Freehold', 'Leasehold','R&R'],
  'Civil': ['Residential Building', 'Industrial Building'],
  'PlantMachinery': ['HEMM','Other Than HEMM P&M','UG P&M', 'Electrical P&M', 'Workshop & Stores P&M', 'Pumps,Pipes & Fittings', 'Communication'],
  'Furniture': ['General'],
  'Vehicle': ['LMV', 'HMV'],
  'Development': ['Development']
};

export const DEFAULT_OPERATIONS = [
  'Surface',
  'UG',
  'Common'
];

export const DEFAULT_INFLATION_INDEXES = [
  'General',
  'Civil Works',
  'Steel & Iron',
  'Equipment',
  'Labour'
];

export const COST_CENTER_OPTIONS = [
    'Coal',
    'OB',
    'Common',
    'Reclaim',
    'Other'
];

export const DEFAULT_CAPITAL_ITEM = {
  name: '', // Added
  capitalHead: 'Plant & Machinery',
  capitalSubHead: 'General',
  capitalGroup: '', // Level 3
  capitalComponent: '', // Level 4
  capitalNature: '',
  capitalSubNature: '',
  operationType: 'Surface',
  capitalPurpose: CapitalPurpose.Initial,
  depreciable: true,
  depreciateToMineLife: false, // New Default
  replacementAllowed: true,
  registrySelectable: false,
  inflationIndex: 'General', // Default
  costCentreId: 'Common',
  gstRate: 18,
  itcEligible: true,
  description: '',
  life: 10,
  isLocked: false,
  amountVector: Array.from({ length: PROJECT_END_YEAR }, (_, i) => ({ year: i + 1, amount: 0 }))
};

export const SAMPLE_REGISTRY_ITEMS: HEMMRegistryItem[] = [
    {
        id: 'REG-001',
        code: 'DUMP-100T',
        name: 'Dumper 100T (CAT 777E)',
        type: 'HEMM',
        capacity: '100 Tonne',
        basePrice: 45000000,
        basePriceDate: '2024-01-01',
        gst: 18,
        gstAmount: 8100000,
        totalUnitPrice: 53100000,
        life: 8,
        fuelType: 'Diesel',
        bhp: 1000,
        workingHours: 5000,
        fuelFactor: 45,
        floatEnginesRequired: true,
        contingencyPercent: 3,
        tyres: true,
        picks: false
    },
    {
        id: 'REG-002',
        code: 'SHOVEL-10M3',
        name: 'Hydraulic Shovel 10m3 (PC2000)',
        type: 'HEMM',
        capacity: '10 Cubic Meter',
        basePrice: 120000000,
        basePriceDate: '2024-01-01',
        gst: 18,
        gstAmount: 21600000,
        totalUnitPrice: 141600000,
        life: 10,
        fuelType: 'Diesel',
        bhp: 1500,
        workingHours: 5000,
        fuelFactor: 80,
        floatEnginesRequired: true,
        contingencyPercent: 5,
        tyres: false,
        picks: true
    },
    {
        id: 'REG-003',
        code: 'DOZER-400HP',
        name: 'Dozer 400HP (D375)',
        type: 'HEMM',
        capacity: '400 HP',
        basePrice: 35000000,
        basePriceDate: '2024-01-01',
        gst: 18,
        gstAmount: 6300000,
        totalUnitPrice: 41300000,
        life: 7,
        fuelType: 'Diesel',
        bhp: 400,
        workingHours: 4000,
        fuelFactor: 35,
        floatEnginesRequired: false,
        contingencyPercent: 2,
        tyres: false,
        picks: true
    },
    {
        id: 'REG-004',
        code: 'BOLERO-CAMPER',
        name: 'Mahindra Bolero Camper',
        type: 'LMV',
        capacity: '5 Seater',
        basePrice: 950000,
        basePriceDate: '2024-01-01',
        gst: 28,
        gstAmount: 266000,
        totalUnitPrice: 1216000,
        life: 5,
        fuelType: 'Diesel',
        bhp: 75,
        workingHours: 2500,
        fuelFactor: 10,
        floatEnginesRequired: false,
        contingencyPercent: 0,
        tyres: true,
        picks: false
    }
];