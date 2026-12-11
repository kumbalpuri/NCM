import React, { useState } from 'react';
import { useNcm } from '../../context/NcmContext';
import { MaterialMasterItem, ProductCategory } from '../../types/ncm';
import {
  Plus,
  Search,
  Check,
  X,
  Edit2,
  Trash2,
  QrCode,
  Database,
} from 'lucide-react';

interface MaterialMasterViewProps {
  onSelectForScan?: (material: MaterialMasterItem) => void;
  embedded?: boolean;
}

const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Power Electronics & Inverters',
  'Battery Packs & Busbars',
  'Stator & Rotor Powertrain',
  'Transmission & E-Axle Gearboxes',
  'Structural Castings & Endplates',
];

export const MaterialMasterView: React.FC<MaterialMasterViewProps> = ({
  onSelectForScan,
  embedded = false,
}) => {
  const {
    materialMaster,
    addMaterialMasterItem,
    updateMaterialMasterItem,
    deleteMaterialMasterItem,
    minifactories,
    quarantineLocations,
    items,
  } = useNcm();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // New Material State
  const [newMat, setNewMat] = useState<{
    materialCode: string;
    materialDescription: string;
    productCategory: ProductCategory;
    defaultLineId: string;
    defaultQuarantineLocation: string;
    uom: 'EA' | 'SET' | 'ASY' | 'PNL';
    standardCostUsd: number;
  }>({
    materialCode: '',
    materialDescription: '',
    productCategory: 'Power Electronics & Inverters',
    defaultLineId: minifactories[0]?.id || 'line-mf01',
    defaultQuarantineLocation: quarantineLocations[0] || 'Bay A · Rack 01 (HV Isolation Cage)',
    uom: 'EA',
    standardCostUsd: 950,
  });

  // Inline Edit State
  const [editDraft, setEditDraft] = useState<MaterialMasterItem | null>(null);

  const filteredMaster = materialMaster.filter(m => {
    if (categoryFilter !== 'all' && m.productCategory !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        m.materialCode.toLowerCase().includes(q) ||
        m.materialDescription.toLowerCase().includes(q) ||
        m.productCategory.toLowerCase().includes(q) ||
        m.defaultQuarantineLocation.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCreateMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMat.materialCode.trim() || !newMat.materialDescription.trim()) return;

    addMaterialMasterItem({
      materialCode: newMat.materialCode.trim().toUpperCase(),
      materialDescription: newMat.materialDescription.trim(),
      productCategory: newMat.productCategory,
      defaultLineId: newMat.defaultLineId,
      defaultQuarantineLocation: newMat.defaultQuarantineLocation,
      uom: newMat.uom,
      standardCostUsd: Number(newMat.standardCostUsd) || 500,
      active: true,
    });

    setNewMat({
      materialCode: '',
      materialDescription: '',
      productCategory: 'Power Electronics & Inverters',
      defaultLineId: minifactories[0]?.id || 'line-mf01',
      defaultQuarantineLocation: quarantineLocations[0] || 'Bay A · Rack 01 (HV Isolation Cage)',
      uom: 'EA',
      standardCostUsd: 950,
    });
    setIsAddingNew(false);
  };

  const startEditing = (item: MaterialMasterItem) => {
    setEditingId(item.id);
    setEditDraft({ ...item });
  };

  const saveEdit = () => {
    if (!editDraft) return;
    updateMaterialMasterItem(editDraft);
    setEditingId(null);
    setEditDraft(null);
  };

  return (
    <div className={embedded ? 'space-y-3' : 'px-4 sm:px-6 py-5 space-y-4'}>
      {!embedded && (
        <div className="bg-white dark:bg-[#1C2228] border border-[#D9D9D9] dark:border-[#2E3742] rounded-[3px] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div>
            <div className="text-[11px] font-mono text-[#6A6D70] dark:text-[#9AA2AA]">
              SAP T-Code: MM03 / MM01 · Plant 1000 (FAC-01) · Storage Location: NCM1
            </div>
            <h1 className="text-base font-bold tracking-tight text-[#32363A] dark:text-[#EAECEE] flex items-center gap-2 mt-0.5">
              <Database className="w-4 h-4 text-[#0A6ED1] dark:text-[#4DB1FF]" />
              <span>Display Material Master: Material Code & Description (MM03)</span>
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setIsAddingNew(!isAddingNew)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0A6ED1] hover:bg-[#0854A0] text-white rounded-[3px] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Material Master (MM01)</span>
          </button>
        </div>
      )}

      {/* Filter & Action Toolbar */}
      <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded p-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search Material Code or Description..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded pl-8 pr-2.5 py-1 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500 w-64"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            aria-label="Filter Material Master by Category"
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded px-2.5 py-1 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
          >
            <option value="all">All Product Categories ({materialMaster.length})</option>
            {PRODUCT_CATEGORIES.map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Showing {filteredMaster.length} of {materialMaster.length} Master Records
          </span>
          {embedded && (
            <button
              type="button"
              onClick={() => setIsAddingNew(!isAddingNew)}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Material Code</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Add New Material Master Form */}
      {isAddingNew && (
        <form
          onSubmit={handleCreateMaterial}
          className="bg-amber-50/70 dark:bg-slate-900 border border-amber-300 dark:border-amber-500/40 rounded p-3.5 space-y-3 text-xs"
        >
          <div className="flex items-center justify-between border-b border-amber-200 dark:border-slate-800 pb-2">
            <span className="font-bold text-slate-900 dark:text-white font-mono">
              New Material Master Entry (Material Code & Description)
            </span>
            <button
              type="button"
              onClick={() => setIsAddingNew(false)}
              className="text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <div>
              <label className="block text-[10px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                Material Code *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. PA-9920-Z"
                value={newMat.materialCode}
                onChange={e => setNewMat({ ...newMat, materialCode: e.target.value })}
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 font-mono font-bold text-slate-900 dark:text-amber-400 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                Material Description *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. High-Voltage SiC Phase Module Assembly"
                value={newMat.materialDescription}
                onChange={e => setNewMat({ ...newMat, materialDescription: e.target.value })}
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                Product Category
              </label>
              <select
                value={newMat.productCategory}
                onChange={e =>
                  setNewMat({ ...newMat, productCategory: e.target.value as ProductCategory })
                }
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1.5 text-slate-900 dark:text-white"
              >
                {PRODUCT_CATEGORIES.map(c => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                Default Minifactory
              </label>
              <select
                value={newMat.defaultLineId}
                onChange={e => setNewMat({ ...newMat, defaultLineId: e.target.value })}
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1.5 font-mono text-slate-900 dark:text-white"
              >
                {minifactories.map(l => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                Std Cost (USD) & UOM
              </label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={1}
                  required
                  value={newMat.standardCostUsd}
                  onChange={e =>
                    setNewMat({ ...newMat, standardCostUsd: Number(e.target.value) })
                  }
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1.5 font-mono text-slate-900 dark:text-white"
                />
                <select
                  value={newMat.uom}
                  onChange={e =>
                    setNewMat({
                      ...newMat,
                      uom: e.target.value as 'EA' | 'SET' | 'ASY' | 'PNL',
                    })
                  }
                  className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-1.5 py-1.5 font-mono text-slate-900 dark:text-white"
                >
                  <option value="EA">EA</option>
                  <option value="ASY">ASY</option>
                  <option value="SET">SET</option>
                  <option value="PNL">PNL</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                Default NCM Location:
              </span>
              <select
                value={newMat.defaultQuarantineLocation}
                onChange={e =>
                  setNewMat({ ...newMat, defaultQuarantineLocation: e.target.value })
                }
                className="flex-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-mono text-slate-900 dark:text-white"
              >
                {quarantineLocations.map(loc => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAddingNew(false)}
                className="px-3 py-1 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded"
              >
                Save to Material Master
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Tabular Material Master SAP ALV Grid */}
      <div className="bg-white dark:bg-[#1C2228] border border-[#D9D9D9] dark:border-[#2E3742] rounded-[3px] overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="sap-alv-table">
            <thead>
              <tr className="font-mono text-[11px]">
                <th className="whitespace-nowrap">Material Number (MARA)</th>
                <th>Material Short Text (MAKT)</th>
                <th>Material Group</th>
                <th className="whitespace-nowrap">Default Work Center</th>
                <th>Default NCM Storage Bin</th>
                <th className="text-center">Base UoM</th>
                <th className="text-right whitespace-nowrap">Standard Price (USD)</th>
                <th className="text-right whitespace-nowrap">Open NCM</th>
                <th className="text-right whitespace-nowrap">SAP Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMaster.map(mat => {
                const isEditing = editingId === mat.id && editDraft;
                const mfLine = minifactories.find(l => l.id === mat.defaultLineId);
                const activeNcmCount = items.filter(
                  i =>
                    i.partNumber.toUpperCase() === mat.materialCode.toUpperCase() &&
                    i.status !== 'cleared_and_issued'
                ).length;

                if (isEditing && editDraft) {
                  return (
                    <tr key={mat.id} className="bg-amber-50/50 dark:bg-slate-800/60">
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={editDraft.materialCode}
                          onChange={e =>
                            setEditDraft({
                              ...editDraft,
                              materialCode: e.target.value.toUpperCase(),
                            })
                          }
                          className="w-28 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 font-mono font-bold text-slate-900 dark:text-amber-400"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={editDraft.materialDescription}
                          onChange={e =>
                            setEditDraft({ ...editDraft, materialDescription: e.target.value })
                          }
                          className="w-full min-w-[180px] bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-slate-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <select
                          value={editDraft.productCategory}
                          onChange={e =>
                            setEditDraft({
                              ...editDraft,
                              productCategory: e.target.value as ProductCategory,
                            })
                          }
                          className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-slate-900 dark:text-white"
                        >
                          {PRODUCT_CATEGORIES.map(c => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-3">
                        <select
                          value={editDraft.defaultLineId}
                          onChange={e =>
                            setEditDraft({ ...editDraft, defaultLineId: e.target.value })
                          }
                          className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 font-mono text-slate-900 dark:text-white"
                        >
                          {minifactories.map(l => (
                            <option key={l.id} value={l.id}>
                              {l.code}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-3">
                        <select
                          value={editDraft.defaultQuarantineLocation}
                          onChange={e =>
                            setEditDraft({
                              ...editDraft,
                              defaultQuarantineLocation: e.target.value,
                            })
                          }
                          className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 font-mono text-slate-900 dark:text-white"
                        >
                          {quarantineLocations.map(loc => (
                            <option key={loc} value={loc}>
                              {loc}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-3 text-center font-mono">{editDraft.uom}</td>
                      <td className="py-2 px-3 text-right">
                        <input
                          type="number"
                          value={editDraft.standardCostUsd}
                          onChange={e =>
                            setEditDraft({
                              ...editDraft,
                              standardCostUsd: Number(e.target.value),
                            })
                          }
                          className="w-20 text-right bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 font-mono text-slate-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {activeNcmCount}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={saveEdit}
                            className="p-1 bg-emerald-500 text-slate-950 rounded hover:bg-emerald-400"
                            title="Save"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setEditDraft(null);
                            }}
                            className="p-1 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr
                    key={mat.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-3 font-mono font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                      {mat.materialCode}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100">
                      {mat.materialDescription}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                      {mat.productCategory}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      <span className="font-semibold text-amber-600 dark:text-amber-400">
                        {mfLine?.code || 'MF-01'}
                      </span>{' '}
                      <span className="text-[11px] text-slate-500 font-sans">
                        · {mfLine?.name.replace(`${mfLine.code} `, '')}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      {mat.defaultQuarantineLocation}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-slate-500 dark:text-slate-400">
                      {mat.uom}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      ${mat.standardCostUsd.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      <span
                        className={
                          activeNcmCount > 0
                            ? 'font-bold text-amber-600 dark:text-amber-400'
                            : 'text-slate-400 dark:text-slate-600'
                        }
                      >
                        {activeNcmCount}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {onSelectForScan && (
                          <button
                            type="button"
                            onClick={() => onSelectForScan(mat)}
                            className="px-2 py-1 bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 rounded text-[11px] font-mono inline-flex items-center gap-1 transition-colors"
                            title="Scan new NC item with this Material Code"
                          >
                            <QrCode className="w-3 h-3" />
                            <span>Scan NC</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => startEditing(mat)}
                          className="p-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          title="Edit Material Master Row"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMaterialMasterItem(mat.id)}
                          className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          title="Delete Material Code"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
