
import React, { useState, useEffect } from 'react';
import { HEMMRegistryItem } from '../types';
import { Save, Calculator, Cpu, Wrench, Settings } from 'lucide-react';

interface RegistryFormProps {
  initialData?: HEMMRegistryItem;
  onSave: (item: HEMMRegistryItem) => void;
  onCancel: () => void;
  title?: string; // Custom title override
  saveButtonText?: string; // Custom button text override
}

const DEFAULT_ITEM: Partial<HEMMRegistryItem> = {
  type: 'HEMM',
  fuelType: 'Diesel',
  gst: 18,
  gstAmount: 0,
  life: 10,
  basePrice: 0,
  totalUnitPrice: 0,
  workingHours: 4000,
  bhp: 0,
  fuelFactor: 0,
  floatEnginesRequired: false,
  contingencyPercent: 0,
  tyres: false,
  picks: false
};

export const RegistryForm: React.FC<RegistryFormProps> = ({ 
    initialData, 
    onSave, 
    onCancel,
    title,
    saveButtonText 
}) => {
  const [formData, setFormData] = useState<Partial<HEMMRegistryItem>>({
    ...DEFAULT_ITEM,
    ...initialData
  });

  const [codeError, setCodeError] = useState(false);

  // Auto-calculate GST Amount and Total Unit Price
  useEffect(() => {
    const base = formData.basePrice || 0;
    const gstRate = formData.gst || 0;
    
    const gstAmt = base * (gstRate / 100);
    const total = base + gstAmt;
    
    setFormData(prev => ({ 
        ...prev, 
        gstAmount: gstAmt,
        totalUnitPrice: total 
    }));
  }, [formData.basePrice, formData.gst]);

  const handleChange = (field: keyof HEMMRegistryItem, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (field === 'code') setCodeError(false);
  };

  const handleSubmit = () => {
    if (!formData.code || !formData.name) {
      setCodeError(true);
      return;
    }
    // Ensure numeric fields are numbers
    const finalData = {
        ...formData,
        id: formData.id || Math.random().toString(36).substr(2, 9),
        basePriceDate: formData.basePriceDate || new Date().toISOString().split('T')[0]
    } as HEMMRegistryItem;

    onSave(finalData);
  };

  const inputClass = "w-full border border-slate-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none";
  const labelClass = "block text-xs font-bold text-slate-500 uppercase mb-1";
  const checkboxClass = "w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500";

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex justify-between items-center sticky top-0 z-20 shadow-md">
          <h2 className="text-lg font-bold flex items-center gap-2">
            {title ? title : (initialData ? 'Edit Registry Item' : 'New Registry Item')}
          </h2>
          <button onClick={onCancel} className="text-slate-400 hover:text-white">✕</button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* 1. Identification */}
            <div className="col-span-full border-b border-slate-100 pb-2 mb-2 font-bold text-slate-700 flex items-center gap-2">
                <Settings className="w-4 h-4 text-indigo-500" />
                Identification & Basic Info
            </div>

            <div className="lg:col-span-1">
                <label className={labelClass}>Asset Code *</label>
                <input 
                    type="text" 
                    value={formData.code || ''} 
                    onChange={e => handleChange('code', e.target.value)}
                    className={`${inputClass} font-mono ${codeError ? 'border-red-500 bg-red-50' : ''}`}
                    placeholder="e.g. DUMP-100T"
                />
            </div>
            <div className="lg:col-span-2">
                <label className={labelClass}>Asset Name *</label>
                <input 
                    type="text" 
                    value={formData.name || ''} 
                    onChange={e => handleChange('name', e.target.value)}
                    className={inputClass}
                    placeholder="e.g. 100T Dumper"
                />
            </div>
            <div>
                <label className={labelClass}>Type</label>
                <select 
                    value={formData.type} 
                    onChange={e => handleChange('type', e.target.value)}
                    className={inputClass}
                >
                    <option value="HEMM">HEMM</option>
                    <option value="LMV">LMV</option>
                    <option value="HMV">HMV</option>
                </select>
            </div>

            {/* 2. Technical Specifications */}
            <div className="col-span-full border-b border-slate-100 pb-2 mb-2 font-bold text-slate-700 flex items-center gap-2 mt-4">
                <Cpu className="w-4 h-4 text-indigo-500" />
                Technical Specifications
            </div>

            <div>
                <label className={labelClass}>Capacity / Size</label>
                <input 
                    type="text" 
                    value={formData.capacity || ''} 
                    onChange={e => handleChange('capacity', e.target.value)}
                    className={inputClass}
                />
            </div>
            <div>
                <label className={labelClass}>Life (Years)</label>
                <input 
                    type="number" 
                    value={formData.life} 
                    onChange={e => handleChange('life', parseFloat(e.target.value))}
                    className={inputClass}
                />
            </div>
            <div>
                <label className={labelClass}>Annual Working Hours</label>
                <input 
                    type="number" 
                    value={formData.workingHours} 
                    onChange={e => handleChange('workingHours', parseFloat(e.target.value))}
                    className={inputClass}
                />
            </div>
             <div>
                <label className={labelClass}>BHP (Power)</label>
                <input 
                    type="number" 
                    value={formData.bhp} 
                    onChange={e => handleChange('bhp', parseFloat(e.target.value))}
                    className={inputClass}
                />
            </div>

            <div>
                <label className={labelClass}>Fuel Type</label>
                <select 
                    value={formData.fuelType} 
                    onChange={e => handleChange('fuelType', e.target.value)}
                    className={inputClass}
                >
                    <option value="Diesel">Diesel</option>
                    <option value="Electric">Electric</option>
                </select>
            </div>
            <div>
                <label className={labelClass}>Fuel Cons. Factor</label>
                <input 
                    type="number" 
                    value={formData.fuelFactor} 
                    onChange={e => handleChange('fuelFactor', parseFloat(e.target.value))}
                    className={inputClass}
                    title="Litres per hour or kWh per hour"
                />
            </div>

            {/* 3. Operational & Consumables */}
            <div className="col-span-full border-b border-slate-100 pb-2 mb-2 font-bold text-slate-700 flex items-center gap-2 mt-4">
                <Wrench className="w-4 h-4 text-indigo-500" />
                Operational & Consumables
            </div>

            <div className="lg:col-span-4 grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200">
                <div className="flex items-center gap-2">
                    <input 
                        type="checkbox" 
                        checked={formData.floatEnginesRequired} 
                        onChange={e => handleChange('floatEnginesRequired', e.target.checked)}
                        className={checkboxClass}
                    />
                    <label className="text-sm text-slate-700">Float Engines Reqd.</label>
                </div>
                <div className="flex items-center gap-2">
                    <input 
                        type="checkbox" 
                        checked={formData.tyres} 
                        onChange={e => handleChange('tyres', e.target.checked)}
                        className={checkboxClass}
                    />
                    <label className="text-sm text-slate-700">Consumable: Tyres</label>
                </div>
                <div className="flex items-center gap-2">
                    <input 
                        type="checkbox" 
                        checked={formData.picks} 
                        onChange={e => handleChange('picks', e.target.checked)}
                        className={checkboxClass}
                    />
                    <label className="text-sm text-slate-700">Consumable: Picks</label>
                </div>
                <div className="flex items-center gap-2">
                     <label className="text-sm font-bold text-slate-500 uppercase whitespace-nowrap">Contingency %:</label>
                     <input 
                        type="number" 
                        value={formData.contingencyPercent}
                        onChange={e => handleChange('contingencyPercent', parseFloat(e.target.value))}
                        className="w-20 border border-slate-300 rounded px-2 py-1 text-sm text-right"
                     />
                </div>
            </div>

            {/* 4. Pricing Section */}
            <div className="col-span-full bg-indigo-50/50 p-4 rounded-lg border border-indigo-100 mt-4">
                <h4 className="font-bold text-indigo-800 text-sm mb-4 flex items-center gap-2">
                    <Calculator className="w-4 h-4" /> Pricing & Valuation (Snapshot)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                        <label className={labelClass}>Base Price (Absolute)</label>
                        <input 
                            type="number" 
                            value={formData.basePrice || ''} 
                            onChange={e => handleChange('basePrice', parseFloat(e.target.value))}
                            className={inputClass + " text-right font-mono font-bold text-slate-800"}
                        />
                         <div className="text-[10px] text-right text-slate-400 mt-1">Date: {new Date().toLocaleDateString()}</div>
                    </div>
                    <div>
                        <label className={labelClass}>GST Rate (%)</label>
                        <input 
                            type="number" 
                            value={formData.gst} 
                            onChange={e => handleChange('gst', parseFloat(e.target.value))}
                            className={inputClass + " text-right"}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>GST Amount</label>
                        <input 
                            type="number" 
                            value={formData.gstAmount} 
                            readOnly
                            className="w-full bg-slate-100 border border-slate-300 rounded px-3 py-2 text-sm text-right text-slate-600"
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Total Unit Price (Base + GST)</label>
                        <input 
                            type="text" 
                            value={formData.totalUnitPrice?.toLocaleString() || '0'} 
                            readOnly
                            className="w-full bg-indigo-100 border border-indigo-300 rounded px-3 py-2 text-sm text-right font-bold text-indigo-900"
                        />
                        <div className="text-[10px] text-right text-indigo-600 mt-1 font-medium">
                            {((formData.totalUnitPrice || 0)/100000).toFixed(2)} Lakhs
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3 sticky bottom-0 z-20">
            <button onClick={onCancel} className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg">Cancel</button>
            <button onClick={handleSubmit} className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium flex items-center gap-2">
                <Save className="w-4 h-4" /> {saveButtonText || 'Save to Registry'}
            </button>
        </div>
      </div>
    </div>
  );
};
