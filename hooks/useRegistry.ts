import { useReducer, useEffect } from 'react';
import { HEMMRegistryItem } from '../types';
import { SAMPLE_REGISTRY_ITEMS } from '../constants';

type RegistryAction =
  | { type: 'ADD_OR_UPDATE'; payload: HEMMRegistryItem }
  | { type: 'DELETE'; payload: string }
  | { type: 'RESET'; payload: HEMMRegistryItem[] };

function registryReducer(state: HEMMRegistryItem[], action: RegistryAction): HEMMRegistryItem[] {
  switch (action.type) {
    case 'ADD_OR_UPDATE':
      if (state.some(i => i.id === action.payload.id)) {
        return state.map(i => i.id === action.payload.id ? action.payload : i);
      }
      return [...state, action.payload];
      
    case 'DELETE':
      return state.filter(i => i.id !== action.payload);

    case 'RESET':
      return action.payload;
      
    default:
      return state;
  }
}

export function useRegistry(initialItems: HEMMRegistryItem[] = SAMPLE_REGISTRY_ITEMS) {
  const [registryItems, dispatch] = useReducer(registryReducer, initialItems);

  useEffect(() => {
      if(initialItems) {
          dispatch({ type: 'RESET', payload: initialItems });
      }
  }, [initialItems]);

  return { 
      registryItems, 
      addOrUpdateRegistryItem: (item: HEMMRegistryItem) => dispatch({ type: 'ADD_OR_UPDATE', payload: item }),
      deleteRegistryItem: (id: string) => dispatch({ type: 'DELETE', payload: id })
  };
}