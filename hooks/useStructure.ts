
import { useReducer, useEffect } from 'react';

type StructureMap = Record<string, string[]>;

type StructureAction =
  | { type: 'ADD_HEAD'; head: string }
  | { type: 'ADD_SUBHEAD'; head: string; subHead: string }
  | { type: 'DELETE_HEAD'; head: string }
  | { type: 'DELETE_SUBHEAD'; head: string; subHead: string }
  | { type: 'RENAME_HEAD'; oldName: string; newName: string }
  | { type: 'RENAME_SUBHEAD_GLOBAL'; oldName: string; newName: string }
  | { type: 'ENSURE_GENERAL'; head: string }
  | { type: 'REORDER_HEADS'; newOrder: string[] }
  | { type: 'RESET'; payload: StructureMap };

function structureReducer(state: StructureMap, action: StructureAction): StructureMap {
  switch (action.type) {
    case 'ADD_HEAD':
      return state[action.head] ? state : { ...state, [action.head]: [] };

    case 'ADD_SUBHEAD':
      const currentSubs = state[action.head] || [];
      if (currentSubs.includes(action.subHead)) return state;
      return { ...state, [action.head]: [...currentSubs, action.subHead] };
    
    case 'ENSURE_GENERAL':
      const existingSubs = state[action.head] || [];
      if (existingSubs.includes('General')) return state;
      return { ...state, [action.head]: [...existingSubs, 'General'] };

    case 'DELETE_HEAD':
      const newState = { ...state };
      delete newState[action.head];
      return newState;

    case 'DELETE_SUBHEAD':
      if (!state[action.head]) return state;
      return { ...state, [action.head]: state[action.head].filter(s => s !== action.subHead) };

    case 'RENAME_HEAD':
      const renamedState: StructureMap = {};
      Object.entries(state).forEach(([k, v]) => {
          if (k === action.oldName) renamedState[action.newName] = v;
          else renamedState[k] = v;
      });
      return renamedState;

    case 'RENAME_SUBHEAD_GLOBAL':
        const globalRenameStruct: StructureMap = {};
        Object.entries(state).forEach(([k, v]) => {
            globalRenameStruct[k] = v.map(s => s === action.oldName ? action.newName : s);
        });
        return globalRenameStruct;

    case 'REORDER_HEADS':
        const orderedState: StructureMap = {};
        // 1. Add keys in the new specific order
        action.newOrder.forEach(key => {
            if (state[key] !== undefined) {
                orderedState[key] = state[key];
            }
        });
        // 2. Add any remaining keys that might have been missed (safety)
        Object.keys(state).forEach(key => {
            if (orderedState[key] === undefined) {
                orderedState[key] = state[key];
            }
        });
        return orderedState;
    
    case 'RESET':
        return action.payload;

    default:
      return state;
  }
}

export function useStructure(initialStructure: StructureMap = {}) {
  const [structure, dispatch] = useReducer(structureReducer, initialStructure);

  useEffect(() => {
    if (initialStructure) {
        dispatch({ type: 'RESET', payload: initialStructure });
    }
  }, [initialStructure]);

  return { 
      structure, 
      dispatchStructure: dispatch 
  };
}
