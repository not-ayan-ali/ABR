import { createContext, useContext } from 'react';

/** False while the start animation is still covering the app. */
export const LaunchContext = createContext(false);

export const useLaunchDone = () => useContext(LaunchContext);
