
import React, { useState } from 'react';
import { SavedProject, SavedVariant, ProjectScalers, MiningType, ProjectType, VariantType, CapitalItem } from './types';
import { ProjectListView } from './views/ProjectListView';
import { ProjectDashboard } from './views/ProjectDashboard';
import { VariantEditor } from './views/VariantEditor';
import { 
    DEFAULT_HEADS, DEFAULT_HEAD_MAP, DEFAULT_NATURES, DEFAULT_NATURE_MAP, DEFAULT_OPERATIONS, SAMPLE_REGISTRY_ITEMS, DEFAULT_CAPITAL_ITEM, DEFAULT_INFLATION_INDEXES, DEFAULT_PLANT_MACHINERY_HEADS 
} from './constants';
import { X, Save, Briefcase, Activity } from 'lucide-react';

// --- MOCK DATA GENERATION ---

// 3. Construct Mock Capital Items
const MOCK_CAPITAL_ITEMS: CapitalItem[] = [
    {
        ...DEFAULT_CAPITAL_ITEM,
        id: 'CAP-001',
        name: '100T Dumper Fleet',
        capitalHead: 'Plant & Machinery',
        capitalSubHead: 'HEMM',
        capitalGroup: 'Hauling',
        capitalNature: 'PlantMachinery',
        capitalSubNature: 'HEMM',
        registrySelectable: true,
        registrySnapshot: SAMPLE_REGISTRY_ITEMS[0], // Dumper 100T
        amountVector: Array.from({ length: 15 }, (_, i) => ({ year: i + 1, amount: 0 })), 
        // Removed pre-calculated planning/results to ensure clean start
    },
    {
        ...DEFAULT_CAPITAL_ITEM,
        id: 'CAP-002',
        name: 'Hydraulic Shovel 10m3',
        capitalHead: 'Plant & Machinery',
        capitalSubHead: 'HEMM',
        capitalGroup: 'Excavation',
        capitalNature: 'PlantMachinery',
        capitalSubNature: 'HEMM',
        registrySelectable: true,
        registrySnapshot: SAMPLE_REGISTRY_ITEMS[1], // Shovel
        amountVector: Array.from({ length: 15 }, (_, i) => ({ year: i + 1, amount: 0 })),
    }
];

// Initial Mock Data (since we don't have a DB)
const MOCK_PROJECT_SCALERS: ProjectScalers = {
    uuid: 'PRJ-001',
    internalJobNo: 'JOB-2024-001',
    sapWbsCode: 'WBS-AA-001',
    projectDisplayName: 'Kalyaneshwari OCP',
    miningType: MiningType.Opencast,
    targetOutput: 4.0,
    constructionYear: 3,
    targetYear: 8,
    projectType: ProjectType.Brownfield,
    projectLife: 25,
    modelVectorLife: 25,
    discountRate: 10.0,
    corporateTaxRate: 25.17
};

const DEFAULT_CONFIG = {
    heads: DEFAULT_HEADS,
    subHeads: DEFAULT_HEAD_MAP,
    natures: DEFAULT_NATURES,
    subNatures: DEFAULT_NATURE_MAP,
    operations: DEFAULT_OPERATIONS,
    inflationIndexes: DEFAULT_INFLATION_INDEXES,
    plantMachineryHeads: DEFAULT_PLANT_MACHINERY_HEADS
};

// Mock Variant
const MOCK_VARIANT: SavedVariant = {
    id: 'VAR-001',
    scalers: {
        variantName: 'Base Variant (With Mock Data)',
        variantNo: 'I',
        variantType: VariantType.Departmental,
        debtEquityRatio: '70:30',
        residualValueRate: 5,
        inflationBase: 'WPI-2024',
        capacityUtilisationParams: 'Standard Norms (85%)',
        equityDiscountRate: 12.0,
        loanRepaymentParams: '10 Years / Moratorium 2',
        workingCapitalInterestParams: '10.5% p.a.',
        fixedCostOpexPercent: 15.0,
        normsParameterConfig: 'CIL Standard Norms 2024',
        floatEnginePercent: 12.5
    },
    capitalItems: MOCK_CAPITAL_ITEMS,
    registryItems: SAMPLE_REGISTRY_ITEMS,
    structure: {
        'Plant & Machinery': ['HEMM', 'General'],
        'Land': ['Freehold']
    }, 
    config: DEFAULT_CONFIG,
    inflationSpecs: {
        
    }
};

// --- MODAL COMPONENTS ---

const CreateProjectModal = ({ isOpen, onClose, onCreate }: { isOpen: boolean, onClose: () => void, onCreate: (data: any) => void }) => {
    const [formData, setFormData] = useState({
        projectDisplayName: '',
        internalJobNo: '',
        miningType: MiningType.Opencast,
        projectType: ProjectType.Greenfield,
        targetOutput: 0
    });

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
                <div className="bg-slate-900 text-white px-6 py-4 flex justify-between items-center">
                    <h3 className="font-bold flex items-center gap-2"><Briefcase className="w-5 h-5" /> New Project</h3>
                    <button onClick={onClose}><X className="w-5 h-5 text-slate-400 hover:text-white" /></button>
                </div>
                <div className="p-6 space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Project Name</label>
                        <input 
                            className="w-full border border-slate-300 rounded p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" 
                            placeholder="e.g. Dhansar OCP"
                            value={formData.projectDisplayName}
                            onChange={e => setFormData({...formData, projectDisplayName: e.target.value})}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Internal Job No.</label>
                        <input 
                            className="w-full border border-slate-300 rounded p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            placeholder="e.g. JOB-2024-X"
                            value={formData.internalJobNo}
                            onChange={e => setFormData({...formData, internalJobNo: e.target.value})}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Mining Type</label>
                            <select 
                                className="w-full border border-slate-300 rounded p-2 text-sm outline-none"
                                value={formData.miningType}
                                onChange={e => setFormData({...formData, miningType: e.target.value as MiningType})}
                            >
                                {Object.values(MiningType).map(v => <option key={v} value={v}>{v}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Project Type</label>
                            <select 
                                className="w-full border border-slate-300 rounded p-2 text-sm outline-none"
                                value={formData.projectType}
                                onChange={e => setFormData({...formData, projectType: e.target.value as ProjectType})}
                            >
                                {Object.values(ProjectType).map(v => <option key={v} value={v}>{v}</option>)}
                            </select>
                        </div>
                    </div>
                     <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Target Output (MTPA)</label>
                        <input 
                            type="number"
                            className="w-full border border-slate-300 rounded p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            placeholder="e.g. 4.0"
                            value={formData.targetOutput || ''}
                            onChange={e => setFormData({...formData, targetOutput: parseFloat(e.target.value)})}
                        />
                    </div>
                </div>
                <div className="bg-slate-50 px-6 py-4 flex justify-end gap-3 border-t border-slate-100">
                    <button onClick={onClose} className="text-slate-500 hover:bg-slate-200 px-4 py-2 rounded-lg text-sm font-medium">Cancel</button>
                    <button 
                        onClick={() => onCreate(formData)} 
                        disabled={!formData.projectDisplayName || !formData.internalJobNo}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg text-sm font-bold disabled:opacity-50 flex items-center gap-2"
                    >
                        <Save className="w-4 h-4" /> Create Project
                    </button>
                </div>
            </div>
        </div>
    );
};

const CreateVariantModal = ({ isOpen, onClose, onCreate }: { isOpen: boolean, onClose: () => void, onCreate: (data: any) => void }) => {
    const [formData, setFormData] = useState({
        variantName: '',
        variantType: VariantType.Departmental,
        debtEquityRatio: '70:30'
    });

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
                 <div className="bg-indigo-900 text-white px-6 py-4 flex justify-between items-center">
                    <h3 className="font-bold flex items-center gap-2"><Activity className="w-5 h-5" /> New Variant</h3>
                    <button onClick={onClose}><X className="w-5 h-5 text-indigo-200 hover:text-white" /></button>
                </div>
                <div className="p-6 space-y-4">
                     <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Variant Name</label>
                        <input 
                            className="w-full border border-slate-300 rounded p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" 
                            placeholder="e.g. Base Case, High Inflation..."
                            value={formData.variantName}
                            onChange={e => setFormData({...formData, variantName: e.target.value})}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                         <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Variant Type</label>
                            <select 
                                className="w-full border border-slate-300 rounded p-2 text-sm outline-none"
                                value={formData.variantType}
                                onChange={e => setFormData({...formData, variantType: e.target.value as VariantType})}
                            >
                                {Object.values(VariantType).map(v => <option key={v} value={v}>{v}</option>)}
                            </select>
                        </div>
                        <div>
                             <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Debt : Equity</label>
                             <input 
                                className="w-full border border-slate-300 rounded p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                value={formData.debtEquityRatio}
                                onChange={e => setFormData({...formData, debtEquityRatio: e.target.value})}
                            />
                        </div>
                    </div>
                </div>
                <div className="bg-slate-50 px-6 py-4 flex justify-end gap-3 border-t border-slate-100">
                    <button onClick={onClose} className="text-slate-500 hover:bg-slate-200 px-4 py-2 rounded-lg text-sm font-medium">Cancel</button>
                    <button 
                        onClick={() => onCreate(formData)} 
                        disabled={!formData.variantName}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg text-sm font-bold disabled:opacity-50 flex items-center gap-2"
                    >
                        <Save className="w-4 h-4" /> Create Variant
                    </button>
                </div>
            </div>
        </div>
    );
}

// Application "Router" State
type AppView = 'HOME' | 'PROJECT_DASHBOARD' | 'VARIANT_EDITOR';

export function App() {
  // --- Global State ---
  // In a real app, this would be Redux, Context, or fetched from an API
  const [projects, setProjects] = useState<SavedProject[]>([
      {
          id: 'PRJ-001',
          scalers: MOCK_PROJECT_SCALERS,
          lastModified: Date.now(),
          variants: [MOCK_VARIANT] // Injected Mock Variant here
      }
  ]);

  const [currentView, setCurrentView] = useState<AppView>('HOME');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);

  // Modal State
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isVariantModalOpen, setIsVariantModalOpen] = useState(false);

  // --- Actions ---

  const handleCreateProject = (data: any) => {
      const newId = `PRJ-${Math.floor(Math.random() * 10000)}`;
      const newProject: SavedProject = {
          id: newId,
          scalers: { 
              ...MOCK_PROJECT_SCALERS, 
              uuid: newId, 
              projectDisplayName: data.projectDisplayName, 
              internalJobNo: data.internalJobNo,
              miningType: data.miningType,
              projectType: data.projectType,
              targetOutput: data.targetOutput || 0
          },
          lastModified: Date.now(),
          variants: []
      };
      setProjects([...projects, newProject]);
      setSelectedProjectId(newId);
      setIsProjectModalOpen(false);
      setCurrentView('PROJECT_DASHBOARD');
  };

  const handleSelectProject = (id: string) => {
      setSelectedProjectId(id);
      setCurrentView('PROJECT_DASHBOARD');
  };

  const handleUpdateProject = (updatedProject: SavedProject) => {
      setProjects(projects.map(p => p.id === updatedProject.id ? updatedProject : p));
  };

  const handleCreateVariant = (data: any) => {
      if (!selectedProjectId) return;
      
      const newVariantId = `VAR-${Math.floor(Math.random() * 10000)}`;
      const newVariant: SavedVariant = {
          id: newVariantId,
          scalers: {
              variantName: data.variantName,
              variantNo: 'I',
              variantType: data.variantType,
              debtEquityRatio: data.debtEquityRatio,
              residualValueRate: 0,
              inflationBase: 'WPI',
              capacityUtilisationParams: 'Standard',
              equityDiscountRate: 12,
              loanRepaymentParams: '',
              workingCapitalInterestParams: '',
              fixedCostOpexPercent: 15,
              normsParameterConfig: '',
              floatEnginePercent: 12.5
          },
          // Initialize new variants with empty items, but you could inject MOCK_CAPITAL_ITEMS here if you wanted all new variants to have data
          capitalItems: [],
          registryItems: SAMPLE_REGISTRY_ITEMS,
          structure: {}, // Start empty
          config: DEFAULT_CONFIG,
          inflationSpecs: {}
      };

      const project = projects.find(p => p.id === selectedProjectId)!;
      const updatedProject = {
          ...project,
          variants: [...project.variants, newVariant],
          lastModified: Date.now()
      };
      handleUpdateProject(updatedProject);
      setIsVariantModalOpen(false);
  };

  const handleCopyVariant = (variantToCopy: SavedVariant) => {
      if (!selectedProjectId) return;
      const newVariantId = `VAR-${Math.floor(Math.random() * 10000)}`;
      const newVariant: SavedVariant = {
          ...JSON.parse(JSON.stringify(variantToCopy)), // Deep copy
          id: newVariantId
      };
      newVariant.scalers.variantName = `${newVariant.scalers.variantName} (Copy)`;

      const project = projects.find(p => p.id === selectedProjectId)!;
      const updatedProject = {
          ...project,
          variants: [...project.variants, newVariant],
          lastModified: Date.now()
      };
      handleUpdateProject(updatedProject);
  };

  const handleSelectVariant = (variantId: string) => {
      setSelectedVariantId(variantId);
      setCurrentView('VARIANT_EDITOR');
  };

  const handleSaveVariant = (updatedVariant: SavedVariant) => {
      if (!selectedProjectId) return;
      const project = projects.find(p => p.id === selectedProjectId)!;
      
      const updatedVariants = project.variants.map(v => v.id === updatedVariant.id ? updatedVariant : v);
      
      const updatedProject = {
          ...project,
          variants: updatedVariants,
          lastModified: Date.now()
      };
      handleUpdateProject(updatedProject);
  };


  // --- Render Logic ---

  const activeProject = projects.find(p => p.id === selectedProjectId);
  const activeVariant = activeProject?.variants.find(v => v.id === selectedVariantId);

  return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
          
          {currentView === 'HOME' && (
              <ProjectListView 
                  projects={projects}
                  onSelectProject={handleSelectProject}
                  onCreateProject={() => setIsProjectModalOpen(true)}
              />
          )}

          {currentView === 'PROJECT_DASHBOARD' && activeProject && (
              <ProjectDashboard 
                  project={activeProject}
                  onUpdateProject={handleUpdateProject}
                  onSelectVariant={handleSelectVariant}
                  onCreateVariant={() => setIsVariantModalOpen(true)}
                  onCopyVariant={handleCopyVariant}
                  onBack={() => setCurrentView('HOME')}
              />
          )}

          {currentView === 'VARIANT_EDITOR' && activeProject && activeVariant && (
              <VariantEditor 
                  project={activeProject}
                  variant={activeVariant}
                  onSaveVariant={handleSaveVariant}
                  onBack={() => setCurrentView('PROJECT_DASHBOARD')}
              />
          )}

          {/* Modals */}
          <CreateProjectModal 
            isOpen={isProjectModalOpen} 
            onClose={() => setIsProjectModalOpen(false)} 
            onCreate={handleCreateProject} 
          />
          <CreateVariantModal
            isOpen={isVariantModalOpen}
            onClose={() => setIsVariantModalOpen(false)}
            onCreate={handleCreateVariant}
          />
      </div>
  );
}

// Fallback Default Export
export default App;
