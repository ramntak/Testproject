import React, { useState, useEffect } from 'react';
import { CapitalItem, CapitalPurpose, HEMMRegistryItem, YearValue } from '../types';
import { COST_CENTER_OPTIONS } from '../constants';
import { validateRegistryCombination, validateREC } from '../services/validationService';
import { Lock, Unlock, Database, AlertCircle, Save, X, Info, Edit3, LayoutGrid, Wrench, Banknote, CheckSquare } from 'lucide-react';
import { RegistryForm } from './RegistryForm';

interface CapitalFormProps {
  initialData?: Partial<CapitalItem>;
  parentItem?: CapitalItem; // If this is a replacement
  fixedClassification?: boolean; // If true, locks Head/SubHead to initialData
  
  // Dependencies Maps
  structure: Record<string, string[]>; // Head -> SubHead[]
  natureMap: Record<string, string[]>; // Nature -> SubNature[]

  // Simple Options
  headOptions: string[];
  natureOptions: string[];
  operationOptions: string[];
  registryOptions: HEMMRegistryItem[]; 
  inflationOptions: string[]; // New
  
  // Scalers
  floatEnginePercent?: number; // New Prop for Calculation
  modelLife: number; // Project Model Vector Life

  onSave: (item: CapitalItem) => void;
  onCancel: () => void;
}

export const CapitalForm: React.FC<CapitalFormProps> = ({ 
    initialData, 
    parentItem, 
    fixedClassification, 
    structure,
    natureMap,
    headOptions,
    natureOptions,
    operationOptions,
    registryOptions,
    inflationOptions,
    floatEnginePercent = 12.5,
    modelLife,
    onSave, 
    onCancel 
}) => {
  // Initialize state merging defaults, parent inheritance, and initial data
  const [formData, setFormData] = useState<Partial<CapitalItem>>(() => {
    const base = initialData || {};
    
    // Ensure amountVector is populated up to modelLife
    let defaultVector: YearValue[] = [];
    
    if (base.amountVector) {
        defaultVector = [...base.amountVector];
    } else {
        // Create new vector
        defaultVector = Array.from({ length: modelLife }, (_, i) => ({ year: i + 1, amount: 0 }));
    }

    // Ensure vector covers the model life (handle case where modelLife increased)
    const currentMaxYear = defaultVector.reduce((max, v) => Math.max(max, v.year), 0);
    if (currentMaxYear < modelLife) {
        for (let i = currentMaxYear + 1; i <= modelLife; i++) {
            defaultVector.push({ year: i, amount: 0 });
        }
    }
    
    // Ensure Year 0 exists if Existing purpose
    const hasYear0 = defaultVector.some(v => v.year === 0);
    if (base.capitalPurpose === CapitalPurpose.Existing && !hasYear0) {
        defaultVector = [{ year: 0, amount: 0 }, ...defaultVector];
    } else if (!base.capitalPurpose && !hasYear0 && parentItem?.capitalPurpose === CapitalPurpose.Existing) {
        // Inheriting existing purpose
         defaultVector = [{ year: 0, amount: 0 }, ...defaultVector];
    }

    if (parentItem) {
        return {
            ...base,
            capitalHead: parentItem.capitalHead,
            capitalSubHead: parentItem.capitalSubHead,
            capitalGroup: parentItem.capitalGroup, // Inherit Level 3
            capitalComponent: parentItem.capitalComponent, // Inherit Level 4
            capitalNature: parentItem.capitalNature,
            capitalSubNature: parentItem.capitalSubNature,
            operationType: parentItem.operationType,
            depreciable: parentItem.depreciable,
            depreciateToMineLife: parentItem.depreciateToMineLife,
            replacementAllowed: parentItem.replacementAllowed,
            registrySelectable: parentItem.registrySelectable,
            registrySnapshot: parentItem.registrySnapshot, 
            costCentreId: parentItem.costCentreId,
            parentId: parentItem.id,
            capitalPurpose: CapitalPurpose.Initial,
            // Prioritize base values (if editing existing child) over parent inheritance
            gstRate: base.gstRate !== undefined ? base.gstRate : parentItem.gstRate,
            itcEligible: base.itcEligible !== undefined ? base.itcEligible : parentItem.itcEligible,
            life: base.life || parentItem.life,
            inflationIndex: base.inflationIndex || parentItem.inflationIndex || 'General',
            
            amountVector: defaultVector,
            isLocked: true,
        };
    }
    return {
        ...base,
        name: base.name || '',
        capitalGroup: base.capitalGroup || '',
        capitalComponent: base.capitalComponent || '',
        capitalPurpose: base.capitalPurpose || CapitalPurpose.Initial,
        depreciable: base.depreciable !== undefined ? base.depreciable : true,
        depreciateToMineLife: base.depreciateToMineLife || false,
        replacementAllowed: base.replacementAllowed !== undefined ? base.replacementAllowed : true,
        registrySelectable: base.registrySelectable !== undefined ? base.registrySelectable : false,
        inflationIndex: base.inflationIndex || 'General',
        gstRate: base.gstRate !== undefined ? base.gstRate : 18,
        itcEligible: base.itcEligible !== undefined ? base.itcEligible : true,
        life: base.life || 10,
        amountVector: defaultVector
    };
  });

  const [error, setError] = useState<string | null>(null);
  const [showRegistryModal, setShowRegistryModal] = useState(false);
  const [showSnapshotEditor, setShowSnapshotEditor] = useState(false);

  // Derived Options based on dependencies
  const currentSubHeadOptions = formData.capitalHead ? (structure[formData.capitalHead] || []) : [];
  const currentSubNatureOptions = formData.capitalNature ? (natureMap[formData.capitalNature] || []) : [];

  // Reset SubHead if Head changes (and not fixed)
  useEffect(() => {
      if (!fixedClassification && formData.capitalHead && formData.capitalSubHead) {
          const validSubHeads = structure[formData.capitalHead] || [];
          if (!validSubHeads.includes(formData.capitalSubHead)) {
              setFormData(prev => ({ ...prev, capitalSubHead: '' }));
          }
      }
  }, [formData.capitalHead, structure, fixedClassification]);

  // Reset SubNature if Nature changes
  useEffect(() => {
      if (formData.capitalNature && formData.capitalSubNature) {
          const validSubNatures = natureMap[formData.capitalNature] || [];
          if (!validSubNatures.includes(formData.capitalSubNature)) {
              setFormData(prev => ({ ...prev, capitalSubNature: '' }));
          }
      }
  }, [formData.capitalNature, natureMap]);

  // Computed checks
  const isRegistryValid = validateRegistryCombination(formData);
  const isREC = formData.capitalPurpose === CapitalPurpose.REC;
  const isExisting = formData.capitalPurpose === CapitalPurpose.Existing;

  // Handlers
  const handleChange = (field: keyof CapitalItem, value: any) => {
    if (formData.isLocked && field !== 'amountVector') return; // Strict Read-Only Check
    
    // Reset dependant fields
    let newData = { ...formData, [field]: value };
    
    // Logic for Purpose change affecting Vector structure
    if (field === 'capitalPurpose') {
        // Re-initialize vector based on new purpose and modelLife
        let newVector = Array.from({ length: modelLife }, (_, i) => ({ year: i + 1, amount: 0 }));
        
        if (value === CapitalPurpose.REC) {
             newData.replacementAllowed = false;
             newData.registrySelectable = false;
             newData.gstRate = 0;
             newData.itcEligible = false;
        } else if (value === CapitalPurpose.Existing) {
             newVector = [{ year: 0, amount: 0 }, ...newVector];
        } 
        newData.amountVector = newVector;
        
        // Clear Gross Value if not Existing
        if (value !== CapitalPurpose.Existing) {
             newData.grossValue = undefined;
        }
    }

    setFormData(newData);
    setError(null);
  };

  // Helper to recalculate the entire vector based on current or new snapshot
  const calculateVectorFromSnapshot = (vector: YearValue[], snapshot: HEMMRegistryItem, overrideGst?: number) => {
        const unitBaseLakhs = snapshot.basePrice / 100000;
        const floatRate = (floatEnginePercent / 100);
        const contRate = (snapshot.contingencyPercent || 0) / 100;
        // Use override GST if provided (for input change), else snapshot GST
        const gstRate = (overrideGst !== undefined ? overrideGst : snapshot.gst) / 100;

        return vector.map(v => {
            const qty = v.quantity || 0;
            if (qty === 0) return { ...v, amount: 0, baseAmount: 0, floatAmount: 0, contingencyAmount: 0, taxableAmount: 0, gstAmount: 0 };
            
            const base = qty * unitBaseLakhs;
            const float = snapshot.floatEnginesRequired ? base * floatRate : 0;
            const taxableBase = base + float;
            const cont = taxableBase * contRate;
            const taxable = taxableBase + cont;
            const gst = taxable * gstRate;
            const total = taxable + gst;
            
            return {
                ...v,
                amount: total,
                quantity: qty,
                baseAmount: base,
                floatAmount: float,
                contingencyAmount: cont,
                taxableAmount: taxable,
                gstAmount: gst
            };
        });
  };

  // --- Snapshot Full Update Logic ---
  const handleSnapshotFullUpdate = (newSnapshot: HEMMRegistryItem) => {
      setFormData(prev => {
          const updated = { ...prev, registrySnapshot: newSnapshot };
          
          // Sync Top Level
          updated.life = newSnapshot.life;
          updated.gstRate = newSnapshot.gst;

          // Recalc Vector
          if (updated.amountVector) {
               updated.amountVector = calculateVectorFromSnapshot(updated.amountVector, newSnapshot);
          }
          return updated;
      });
      setShowSnapshotEditor(false);
  };

  const calculateFullVector = (quantity: number, year: number): YearValue => {
     // Helper to calculate cost components from Registry Snapshot
     // Registry Logic: Quantity -> Base Price -> Float -> Contingency -> Taxable -> GST -> Total
     const snapshot = formData.registrySnapshot;
     if (!snapshot) return { year, amount: quantity, quantity: undefined };

     // Values in Registry are often stored as Total Unit Price, need to be careful.
     // HEMMRegistryItem stores: basePrice, gstAmount, totalUnitPrice.
     const unitBaseLakhs = snapshot.basePrice / 100000;
     const baseAmount = quantity * unitBaseLakhs;
     
     // 1. Float Engine Calculation (On Base)
     let floatAmount = 0;
     if (snapshot.floatEnginesRequired) {
         floatAmount = baseAmount * (floatEnginePercent / 100);
     }

     // 2. Contingency Calculation (On Base + Float)
     const contingencyRate = (snapshot.contingencyPercent || 0) / 100;
     const taxableBase = baseAmount + floatAmount;
     const contingencyAmount = taxableBase * contingencyRate;

     // 3. Taxable Amount (Base + Float + Contingency)
     const taxableAmount = taxableBase + contingencyAmount;

     // 4. GST Calculation
     // Use item's GST rate if available, otherwise current form rate
     const effectiveGstRate = (formData.gstRate !== undefined ? formData.gstRate : snapshot.gst) / 100;
     const gstAmount = taxableAmount * effectiveGstRate;

     // 5. Total (GST Inclusive)
     const totalAmount = taxableAmount + gstAmount;

     return {
         year,
         amount: totalAmount, // Vector 'amount' is always Total (Inclusive)
         quantity: quantity,
         baseAmount,
         floatAmount,
         contingencyAmount,
         taxableAmount,
         gstAmount
     };
  };

  const handleVectorChange = (year: number, value: string) => {
      if (!formData.amountVector) return;
      const val = parseFloat(value) || 0;
      
      let newVector;

      if (formData.registrySnapshot) {
          // Registry Mode: Input is Quantity
          const calculatedEntry = calculateFullVector(val, year);
          newVector = formData.amountVector.map(v => v.year === year ? calculatedEntry : v);
      } else {
          // Manual Mode: Input is Total Amount (GST Inclusive)
          // We must back-calculate GST
          const gstRate = (formData.gstRate || 0) / 100;
          const baseAmount = val / (1 + gstRate);
          const gstAmount = val - baseAmount;

          newVector = formData.amountVector.map(v => 
             v.year === year ? { 
                 year,
                 amount: val, 
                 quantity: undefined,
                 baseAmount: baseAmount,
                 gstAmount: gstAmount,
                 taxableAmount: baseAmount, // For manual, taxable = base (no separate float/cont)
                 floatAmount: 0,
                 contingencyAmount: 0
             } : v
          );
      }
      setFormData({ ...formData, amountVector: newVector });
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>, startYear: number) => {
    e.preventDefault();
    if (!formData.amountVector) return;

    const clipboardData = e.clipboardData.getData('text');
    if (!clipboardData) return;
    const rawValues = clipboardData.split(/[\t\n]+/).map(v => v.trim()).filter(v => v !== '');
    if (rawValues.length === 0) return;

    const newVector = [...formData.amountVector];
    const startIndex = newVector.findIndex(v => v.year === startYear);
    if (startIndex === -1) return;

    let hasChanges = false;
    rawValues.forEach((valStr, i) => {
        const targetIndex = startIndex + i;
        // Ensure we don't paste beyond the vector bounds (which now respect modelLife)
        if (targetIndex < newVector.length) {
            const cleanVal = parseFloat(valStr.replace(/,/g, ''));
            if (!isNaN(cleanVal)) {
                if (formData.registrySnapshot) {
                    const calculatedEntry = calculateFullVector(cleanVal, newVector[targetIndex].year);
                    newVector[targetIndex] = calculatedEntry;
                } else {
                    // Manual Back-Calculation
                    const gstRate = (formData.gstRate || 0) / 100;
                    const baseAmount = cleanVal / (1 + gstRate);
                    const gstAmount = cleanVal - baseAmount;
                    
                    newVector[targetIndex] = { 
                        ...newVector[targetIndex], 
                        amount: cleanVal, 
                        quantity: undefined,
                        baseAmount,
                        gstAmount,
                        taxableAmount: baseAmount,
                        floatAmount: 0,
                        contingencyAmount: 0
                    };
                }
                hasChanges = true;
            }
        }
    });

    if (hasChanges) {
        setFormData({ ...formData, amountVector: newVector });
    }
  };

  const handleLock = () => {
    // Validate HARD FAIL conditions before locking
    if (!isRegistryValid && formData.registrySelectable) {
        setError("Invalid Registry Combination: Check Nature and Sub Nature.");
        return;
    }
    
    if (isREC) {
        const recErr = validateREC(formData as CapitalItem);
        if (recErr) { setError(recErr); return; }
    }

    if (formData.registrySelectable && !formData.registrySnapshot) {
        setError("You enabled Registry Selection but did not select an item.");
        return;
    }
    
    // Existing Capital Check
    if (formData.capitalPurpose === CapitalPurpose.Existing && (!formData.grossValue || formData.grossValue <= 0)) {
        setError("Gross Value (Original Cost) is required for Existing assets.");
        return;
    }

    if (!formData.capitalHead || !formData.capitalSubHead) {
        setError("Capital Head Title and Capital Head are required.");
        return;
    }

    if (!formData.capitalNature || !formData.capitalSubNature) {
        setError("Capital Nature and Sub-Nature are required.");
        return;
    }
    
    if (!formData.costCentreId) {
        setError("Cost Center is required.");
        return;
    }
    
    if (!formData.life || formData.life <= 0) {
        setError("Asset Life must be greater than 0.");
        return;
    }

    setFormData({ ...formData, isLocked: true });
    setError(null);
  };

  const handleUnlock = () => {
      setFormData({ ...formData, isLocked: false });
  };

  const handleSave = () => {
      if (!formData.isLocked) {
          setError("You must FREEZE properties before saving.");
          return;
      }
      // Ensure name is set, if not, use registry name or nature
      const finalName = formData.name || formData.registrySnapshot?.name || formData.capitalSubNature;
      onSave({ ...formData, name: finalName } as CapitalItem);
  };

  const handleRegistrySelect = (item: HEMMRegistryItem) => {
      // Create a new partial with the updated snapshot
      const updatedPartial: Partial<CapitalItem> = {
          ...formData,
          registrySnapshot: item,
          name: item.name, // Auto-fill name
          description: formData.description || item.name,
          gstRate: item.gst,
          life: item.life 
      };

      // Recalculate vector if quantities exist in current formData
      if (formData.amountVector) {
          updatedPartial.amountVector = calculateVectorFromSnapshot(formData.amountVector, item);
      }

      setFormData(updatedPartial);
      setShowRegistryModal(false);
  };

  // Render Helpers
  const renderSelect = (label: string, field: keyof CapitalItem, options: string[], disabled = false) => (
    <div className="mb-4">
      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{label}</label>
      <select 
        value={String(formData[field] || '')}
        onChange={e => handleChange(field, e.target.value)}
        disabled={formData.isLocked || disabled || (!!parentItem && field !== 'description' && field !== 'inflationIndex')} 
        className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5 disabled:opacity-50 disabled:bg-slate-200"
      >
        <option value="">Select...</option>
        {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    </div>
  );

  const renderInput = (label: string, field: keyof CapitalItem, type: 'text'|'number' = 'text', placeholder = '', disabled = false) => (
    <div className="mb-4">
        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{label}</label>
        <input 
            type={type}
            value={formData[field] !== undefined ? String(formData[field]) : ''}
            onChange={e => handleChange(field, type === 'number' ? parseFloat(e.target.value) : e.target.value)}
            disabled={formData.isLocked || disabled}
            placeholder={placeholder}
            className="w-full bg-white border border-slate-300 text-slate-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5 disabled:opacity-50 disabled:bg-slate-200"
        />
    </div>
  );

  const renderBoolean = (label: string, field: keyof CapitalItem, disabled = false) => (
    <div className="flex items-center mb-4 p-2 border border-slate-200 rounded bg-white">
        <input 
            type="checkbox"
            checked={!!formData[field]}
            onChange={e => handleChange(field, e.target.checked)}
            disabled={formData.isLocked || disabled || (!!parentItem)}
            className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
        />
        <label className="ml-2 text-sm font-medium text-slate-900">{label}</label>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-[95vw] max-h-[90vh] flex flex-col overflow-hidden relative">
        
        {/* Header */}
        <div className="bg-slate-800 text-white px-6 py-4 flex justify-between items-center shrink-0">
          <h2 className="text-lg font-bold flex items-center gap-2">
            {parentItem ? 'Replacement Capital Entry' : 'New Capital Item'}
            {formData.isLocked && <Lock className="w-4 h-4 text-emerald-400" />}
          </h2>
          <button onClick={onCancel} className="text-slate-400 hover:text-white" aria-label="Close modal">✕</button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto grow">
          {error && (
              <div className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  {error}
              </div>
          )}

          {/* GROUP 1: PRESENTATION SETTINGS */}
          <div className={`mb-6 bg-slate-50 p-4 rounded-lg border border-slate-200 transition-opacity ${formData.isLocked ? 'opacity-70 pointer-events-none' : ''}`}>
             <h3 className="font-bold text-slate-700 mb-3 text-sm uppercase flex items-center gap-2 border-b border-slate-200 pb-2">
                <LayoutGrid className="w-4 h-4 text-indigo-600"/> Presentation Settings
             </h3>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {renderSelect("Capital Head Title", "capitalHead", headOptions, fixedClassification)}
                {renderSelect("Capital Head", "capitalSubHead", currentSubHeadOptions, fixedClassification || !formData.capitalHead)}
                {renderInput("Capital Sub-Head (Optional)", "capitalGroup", "text", "e.g. Civil Works")}
                {renderInput("Capital Group (Optional)", "capitalComponent", "text", "e.g. Foundation")}
                <div className="lg:col-span-2">
                    {renderInput("Item Name / Particulars", "name", "text", "e.g. 33kV Substation")}
                </div>
             </div>
          </div>

          {/* GROUP 2: TECHNICAL SETTINGS */}
          <div className={`mb-6 bg-slate-50 p-4 rounded-lg border border-slate-200 transition-opacity ${formData.isLocked ? 'opacity-70 pointer-events-none' : ''}`}>
             <h3 className="font-bold text-slate-700 mb-3 text-sm uppercase flex items-center gap-2 border-b border-slate-200 pb-2">
                <Wrench className="w-4 h-4 text-indigo-600"/> Technical Settings
             </h3>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {renderSelect("Capital Nature", "capitalNature", natureOptions)}
                {renderSelect("Capital Sub Nature", "capitalSubNature", currentSubNatureOptions, !formData.capitalNature)}
                {renderSelect("Operation Type", "operationType", operationOptions)}
                {renderSelect("Cost Center", "costCentreId", COST_CENTER_OPTIONS)}
             </div>
             
             {/* Registry Link Button */}
             {formData.registrySelectable && !formData.isLocked && (
                 <div className="mt-4">
                     <button 
                        onClick={() => setShowRegistryModal(true)}
                        disabled={!isRegistryValid}
                        className={`flex items-center gap-2 w-full justify-center p-3 border-2 border-dashed rounded-lg transition-colors ${formData.registrySnapshot ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-indigo-300 text-indigo-600 hover:bg-indigo-50'}`}
                     >
                        <Database className="w-4 h-4" />
                        {formData.registrySnapshot ? 
                            `Selected: ${formData.registrySnapshot.name} (${formData.registrySnapshot.code})` : 
                            (isRegistryValid ? "Select from Asset Registry" : "Invalid Classification for Registry")
                        }
                     </button>
                 </div>
             )}
             
             {/* Snapshot Edit Button */}
             {formData.registrySnapshot && (
                 <div className="mt-2">
                     <button
                        onClick={() => setShowSnapshotEditor(true)}
                        disabled={formData.isLocked}
                        className="text-sm text-slate-500 hover:text-indigo-600 flex items-center gap-1 underline"
                     >
                         <Edit3 className="w-3 h-3" /> Edit Snapshot Details
                     </button>
                 </div>
             )}
          </div>

          {/* GROUP 3: INVESTMENT SETTINGS */}
          <div className={`mb-6 bg-slate-50 p-4 rounded-lg border border-slate-200 transition-opacity ${formData.isLocked ? 'opacity-70 pointer-events-none' : ''}`}>
             <h3 className="font-bold text-slate-700 mb-3 text-sm uppercase flex items-center gap-2 border-b border-slate-200 pb-2">
                <Banknote className="w-4 h-4 text-indigo-600"/> Investment Settings
             </h3>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {renderSelect("Purpose", "capitalPurpose", Object.values(CapitalPurpose))}
                {renderSelect("Inflation Base", "inflationIndex", inflationOptions)}
                
                {/* Special Logic for Life & GST: If Snapshot, they update it */}
                <div className="mb-4">
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Asset Life (Years) *</label>
                    <input 
                        type="number" 
                        value={formData.life || ''}
                        onChange={e => {
                            const val = parseFloat(e.target.value);
                            if (formData.registrySnapshot) {
                                setFormData(prev => ({
                                    ...prev,
                                    life: val,
                                    registrySnapshot: { ...prev.registrySnapshot!, life: val }
                                }));
                            } else {
                                handleChange('life', val);
                            }
                        }}
                        disabled={formData.isLocked || (!!parentItem)} 
                        className="w-full bg-white border border-slate-300 text-slate-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5 disabled:opacity-50 disabled:bg-slate-200"
                    />
                </div>

                <div className="mb-4">
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">GST Rate (%)</label>
                    <input 
                        type="number" 
                        value={formData.gstRate || 0}
                        onChange={e => {
                             const val = parseFloat(e.target.value);
                             if (formData.registrySnapshot) {
                                 setFormData(prev => ({
                                     ...prev,
                                     gstRate: val,
                                     registrySnapshot: { ...prev.registrySnapshot!, gst: val },
                                     amountVector: prev.amountVector ? calculateVectorFromSnapshot(prev.amountVector, prev.registrySnapshot!, val) : prev.amountVector
                                 }));
                             } else {
                                 handleChange('gstRate', val);
                             }
                        }}
                        disabled={formData.isLocked} 
                        className="w-full bg-white border border-slate-300 text-slate-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5 disabled:opacity-50 disabled:bg-slate-200"
                    />
                </div>

                {isExisting && (
                    <div className="mb-4 animate-in fade-in slide-in-from-top-1 duration-200">
                        <label className="block text-xs font-bold text-indigo-600 uppercase mb-1">Gross Value (Original)</label>
                        <input 
                            type="number" 
                            value={formData.grossValue || ''}
                            onChange={e => handleChange('grossValue', parseFloat(e.target.value))}
                            disabled={formData.isLocked}
                            placeholder="Original Cost..."
                            className="w-full bg-white border border-indigo-300 text-indigo-900 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2.5 disabled:opacity-50 disabled:bg-slate-200 font-bold"
                        />
                    </div>
                )}
                
                {formData.registrySnapshot && (
                    <div className="mb-4">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Base Price (Lakhs)</label>
                        <div className="w-full bg-slate-200 border border-slate-300 text-slate-600 text-sm rounded-lg px-3 py-2.5 font-bold cursor-not-allowed">
                            {((formData.registrySnapshot.basePrice || 0) / 100000).toFixed(2)}
                        </div>
                    </div>
                )}
             </div>
          </div>

          {/* GROUP 4: FLAGGING */}
          <div className={`mb-6 bg-white p-4 rounded-lg border border-slate-200 transition-opacity ${formData.isLocked ? 'opacity-70 pointer-events-none' : ''}`}>
             <h3 className="font-bold text-slate-700 mb-3 text-sm uppercase flex items-center gap-2 border-b border-slate-200 pb-2">
                <CheckSquare className="w-4 h-4 text-indigo-600"/> Flagging
             </h3>
             <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {renderBoolean("Depreciable", "depreciable")}
                {renderBoolean("Limit Depr. to Mine Life", "depreciateToMineLife", !formData.depreciable)} 
                {renderBoolean("Replacement Allowed", "replacementAllowed", isREC)}
                {renderBoolean("Registry Selectable", "registrySelectable", isREC)}
                {renderBoolean("ITC Eligible", "itcEligible", isREC)}
             </div>
          </div>

          {/* Freeze Controls */}
          <div className="flex justify-center mb-8 border-t-2 border-dashed border-slate-200 py-4 bg-slate-50 -mx-6 px-6">
              {!formData.isLocked ? (
                  <button onClick={handleLock} className="flex items-center gap-2 bg-slate-800 text-white px-6 py-2 rounded-full hover:bg-slate-700">
                      <Lock className="w-4 h-4" /> Freeze Properties to Enter Amount
                  </button>
              ) : (
                  <button onClick={handleUnlock} className="flex items-center gap-2 text-slate-500 hover:text-slate-800">
                      <Unlock className="w-4 h-4" /> Unlock Properties
                  </button>
              )}
          </div>

          {/* Section 2: Time Vectors */}
          {formData.isLocked && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
               <div className="col-span-full flex justify-between items-center border-b border-slate-200 pb-2 mb-4">
                  <span className="font-bold text-slate-700">2. {formData.registrySnapshot ? 'Phasing Schedule (Number of Units)' : 'Cost Vectors (INR Lakhs) - GST Inclusive'}</span>
                  
                  <div className="flex items-center gap-4 text-xs">
                     {isREC && (
                        <span className="bg-amber-100 text-amber-800 px-2 py-1 rounded font-bold border border-amber-200">
                            REC Mode: Auto-Calculated (Entry Disabled)
                        </span>
                     )}
                     {formData.registrySnapshot && (
                          <div className="flex items-center gap-4">
                            <div className="flex items-center bg-slate-100 rounded border border-slate-300 overflow-hidden">
                                <span className="px-2 text-[10px] text-slate-500 font-bold border-r border-slate-300 bg-slate-50">BASE (L)</span>
                                <span className="w-16 px-2 py-0.5 text-xs text-right font-bold text-slate-700 bg-transparent block">
                                    {(formData.registrySnapshot.basePrice / 100000).toFixed(2)}
                                </span>
                            </div>

                            {formData.registrySnapshot.floatEnginesRequired && (
                                <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded border border-blue-100">
                                    Float: <strong>{floatEnginePercent}%</strong>
                                </span>
                            )}
                            <span className="bg-orange-50 text-orange-700 px-2 py-1 rounded border border-orange-100">
                                Cont.: <strong>{formData.registrySnapshot.contingencyPercent}%</strong>
                            </span>
                          </div>
                     )}
                     {!formData.registrySnapshot && (
                         <span className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded border border-indigo-100">
                             GST Rate: <strong>{formData.gstRate}%</strong> (Inclusive in Entry)
                         </span>
                     )}
                  </div>
               </div>
               
               <div className="flex gap-2 overflow-x-auto pb-4 px-1">
                   {formData.amountVector?.filter(vec => vec.year <= modelLife).map((vec) => (
                       <div key={vec.year} className="min-w-[100px] flex-shrink-0 relative group">
                           <label className={`block text-[10px] font-bold mb-1 uppercase text-center ${vec.year === 0 ? 'text-indigo-600' : 'text-slate-400'}`}>
                                {vec.year === 0 ? 'Net Value (Yr 0)' : `Year ${vec.year}`}
                           </label>
                           <input 
                              type="number" 
                              value={formData.registrySnapshot ? (vec.quantity || '') : (vec.amount || '')}
                              onChange={(e) => handleVectorChange(vec.year, e.target.value)}
                              onPaste={(e) => handlePaste(e, vec.year)}
                              disabled={isREC}
                              className={`w-full text-right p-2 border rounded focus:ring-indigo-500 focus:border-indigo-500 text-sm font-mono 
                                ${formData.registrySnapshot ? 'border-indigo-300 bg-indigo-50' : 'border-slate-300'}
                                ${isREC ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : ''}
                                ${vec.year === 0 ? 'bg-indigo-50 border-indigo-400' : ''}
                              `}
                              placeholder="0"
                           />
                           {formData.registrySnapshot ? (
                               <div className="text-[10px] text-right text-slate-500 mt-1 font-mono flex flex-col items-end">
                                   <span className="font-bold">Tot: {(vec.amount || 0).toFixed(2)} L</span>
                                   {(vec.gstAmount || 0) > 0 && <span className="text-purple-400 text-[9px]">GST: {vec.gstAmount?.toFixed(1)}</span>}
                               </div>
                           ) : (
                               <div className="text-[10px] text-right text-slate-500 mt-1 font-mono flex flex-col items-end">
                                   {(vec.baseAmount || 0) > 0 && <span className="text-slate-400 text-[9px]">Base: {vec.baseAmount?.toFixed(1)}</span>}
                                   {(vec.gstAmount || 0) > 0 && <span className="text-purple-400 text-[9px]">GST: {vec.gstAmount?.toFixed(1)}</span>}
                               </div>
                           )}
                       </div>
                   ))}
               </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex justify-end gap-3 shrink-0">
          <button onClick={onCancel} className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg">Cancel</button>
          <button 
            onClick={handleSave} 
            disabled={!formData.isLocked}
            className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-2"
          >
            <Save className="w-4 h-4" /> Save Capital Item
          </button>
        </div>

      </div>

      {/* REGISTRY SELECTION MODAL */}
      {showRegistryModal && (
        <div className="absolute inset-0 bg-white/95 z-[60] flex flex-col p-6 animate-in fade-in duration-200">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h3 className="text-xl font-bold text-slate-800">Select Registry Asset</h3>
                    <p className="text-sm text-slate-500">Choose equipment to snapshot parameters.</p>
                </div>
                <button onClick={() => setShowRegistryModal(false)} className="p-2 hover:bg-slate-100 rounded-full" aria-label="Close modal">
                    <X className="w-6 h-6 text-slate-500" />
                </button>
            </div>

            <div className="overflow-auto border border-slate-200 rounded-lg shadow-sm">
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-xs sticky top-0">
                        <tr>
                            <th className="px-4 py-3">Code</th>
                            <th className="px-4 py-3">Asset</th>
                            <th className="px-4 py-3">Type</th>
                            <th className="px-4 py-3 text-right">Unit Price (Total)</th>
                            <th className="px-4 py-3"></th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {registryOptions.map(item => (
                            <tr key={item.id} className="hover:bg-blue-50 group">
                                <td className="px-4 py-3 font-mono text-slate-600">{item.code}</td>
                                <td className="px-4 py-3 font-medium text-slate-900">{item.name}</td>
                                <td className="px-4 py-3">
                                    <span className="text-[10px] bg-slate-200 px-1.5 py-0.5 rounded">{item.type}</span>
                                </td>
                                <td className="px-4 py-3 text-right font-bold text-slate-800">{item.totalUnitPrice.toLocaleString()}</td>
                                <td className="px-4 py-3 text-right">
                                    <button 
                                        onClick={() => handleRegistrySelect(item)}
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded text-xs font-bold"
                                    >
                                        Select
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            
            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg flex gap-3 text-sm text-blue-800">
                <Info className="w-5 h-5 shrink-0" />
                <p>
                    <strong>Note:</strong> Selecting an item creates a <strong>Snapshot</strong>. 
                    Changes to the master registry later will NOT affect this item unless you manually update it here.
                    The Cost Vector will be calculated as <em>Quantity × Snapshot Unit Price</em>.
                </p>
            </div>
        </div>
      )}

      {/* SNAPSHOT EDITOR MODAL (Reusing Registry Form) */}
      {showSnapshotEditor && formData.registrySnapshot && (
          <RegistryForm 
              initialData={formData.registrySnapshot}
              title="Edit Snapshot Parameters"
              saveButtonText="Update Snapshot"
              onSave={handleSnapshotFullUpdate}
              onCancel={() => setShowSnapshotEditor(false)}
          />
      )}

    </div>
  );
};