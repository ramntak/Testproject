
import { useReducer, useEffect } from 'react';
import { DEFAULT_HEADS, DEFAULT_HEAD_MAP, DEFAULT_NATURES, DEFAULT_NATURE_MAP, DEFAULT_OPERATIONS, DEFAULT_INFLATION_INDEXES } from '../constants';

export interface ConfigState {
  heads: string[];
  subHeads: Record<string, string[]>; // Head -> SubHead Map
  natures: string[];
  subNatures: Record<string, string[]>; // Nature -> SubNatures Map
  operations: string[];
  inflationIndexes: string[]; // New: List of available Inflation Bases
}

export type ConfigListKey = keyof ConfigState;

type ConfigAction =
  | { type: 'ADD'; list: ConfigListKey; value: string; parent?: string }
  | { type: 'DELETE'; list: ConfigListKey; value: string; parent?: string }
  | { type: 'UPDATE'; list: ConfigListKey; oldValue: string; newValue: string; parent?: string }
  | { type: 'RESET'; payload: ConfigState };

const defaultState: ConfigState = {
  heads: DEFAULT_HEADS,
  subHeads: DEFAULT_HEAD_MAP,
  natures: DEFAULT_NATURES,
  subNatures: DEFAULT_NATURE_MAP,
  operations: DEFAULT_OPERATIONS,
  inflationIndexes: DEFAULT_INFLATION_INDEXES
};

function configReducer(state: ConfigState, action: ConfigAction): ConfigState {
  // Handle Map updates (SubNatures AND SubHeads)
  if ((action.type === 'ADD' || action.type === 'DELETE' || action.type === 'UPDATE') && 
      (action.list === 'subNatures' || action.list === 'subHeads') && action.parent) {
      // @ts-ignore - Dynamic key access on Record<string, string[]>
      const map = state[action.list] as Record<string, string[]>;
      const currentList = map[action.parent] || [];
      
      let newMap = { ...map };

      switch (action.type) {
          case 'ADD':
              if (currentList.includes(action.value)) return state;
              newMap[action.parent] = [...currentList, action.value];
              return { ...state, [action.list]: newMap };
          case 'DELETE':
              newMap[action.parent] = currentList.filter(i => i !== action.value);
              return { ...state, [action.list]: newMap };
          case 'UPDATE':
              if (currentList.includes(action.newValue)) return state;
              newMap[action.parent] = currentList.map(i => i === action.oldValue ? action.newValue : i);
              return { ...state, [action.list]: newMap };
      }
  }

  // Handle Array updates (Everything else)
  if (action.type !== 'RESET' && Array.isArray(state[action.list])) {
      const list = state[action.list] as string[];
      switch (action.type) {
        case 'ADD':
          if (list.includes(action.value)) return state;
          return { ...state, [action.list]: [...list, action.value] };

        case 'DELETE':
          return { ...state, [action.list]: list.filter(i => i !== action.value) };

        case 'UPDATE':
           if (list.includes(action.newValue)) return state;
           return { ...state, [action.list]: list.map(i => i === action.oldValue ? action.newValue : i) };
      }
  }

  if (action.type === 'RESET') {
      return action.payload;
  }

  return state;
}

export function useConfiguration(initialConfig: ConfigState = defaultState) {
  const [config, dispatch] = useReducer(configReducer, initialConfig);

  useEffect(() => {
    if(initialConfig) {
        dispatch({ type: 'RESET', payload: initialConfig });
    }
  }, [initialConfig]);

  return { config, dispatchConfig: dispatch };
}
