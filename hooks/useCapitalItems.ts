
import { useReducer, useEffect } from 'react';
import { CapitalItem } from '../types';

type CapitalAction =
  | { type: 'ADD_OR_UPDATE'; payload: CapitalItem }
  | { type: 'BULK_UPSERT'; payload: CapitalItem[] }
  | { type: 'DELETE'; payload: string }
  | { type: 'DELETE_BY_HEAD'; head: string }
  | { type: 'DELETE_BY_SUBHEAD'; head: string; subHead: string }
  | { type: 'CASCADE_UPDATE'; field: keyof CapitalItem; oldValue: string; newValue: string }
  | { type: 'RESET'; payload: CapitalItem[] };

function capitalReducer(state: CapitalItem[], action: CapitalAction): CapitalItem[] {
  switch (action.type) {
    case 'ADD_OR_UPDATE':
      // Basic ID gen if missing
      const item = { ...action.payload, id: action.payload.id || Math.random().toString(36).substr(2, 9) };
      
      if (state.some(i => i.id === item.id)) {
        return state.map(i => i.id === item.id ? item : i);
      }
      return [...state, item];

    case 'BULK_UPSERT':
      const itemMap = new Map(state.map(i => [i.id, i]));
      action.payload.forEach(u => {
          const final = { ...u, id: u.id || Math.random().toString(36).substr(2, 9) };
          itemMap.set(final.id, final);
      });
      return Array.from(itemMap.values());

    case 'DELETE':
      // Remove item and any replacements (children)
      return state.filter(i => i.id !== action.payload && i.parentId !== action.payload);

    case 'DELETE_BY_HEAD':
      return state.filter(i => i.capitalHead !== action.head);

    case 'DELETE_BY_SUBHEAD':
      return state.filter(i => !(i.capitalHead === action.head && i.capitalSubHead === action.subHead));

    case 'CASCADE_UPDATE':
      return state.map(item => 
         item[action.field] === action.oldValue ? { ...item, [action.field]: action.newValue } : item
      );

    case 'RESET':
        return action.payload;

    default:
      return state;
  }
}

export function useCapitalItems(initialItems: CapitalItem[] = []) {
  const [items, dispatch] = useReducer(capitalReducer, initialItems);

  // Sync if initialItems changes (e.g. switching variants)
  useEffect(() => {
     if (initialItems) {
         dispatch({ type: 'RESET', payload: initialItems });
     }
  }, [initialItems]);

  return { 
    items, 
    dispatchItems: dispatch 
  };
}
