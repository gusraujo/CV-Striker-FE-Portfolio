'use client';

import { createContext, useContext } from 'react';

interface AnimationContextValue {
  disableReveal: boolean;
}

export const AnimationContext = createContext<AnimationContextValue>({ disableReveal: false });

export function useAnimationContext() {
  return useContext(AnimationContext);
}
