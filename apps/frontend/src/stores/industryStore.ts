import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { IndustryKey } from '../types/industry';

interface IndustryState {
  selectedIndustry: IndustryKey;
  setIndustry: (key: IndustryKey) => void;
}

export const useIndustryStore = create<IndustryState>()(
  persist(
    (set) => ({
      selectedIndustry: 'default',
      setIndustry: (key) => set({ selectedIndustry: key }),
    }),
    { name: 'goemu-industry' }
  )
);
