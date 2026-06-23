import { createContext, useContext, useState } from 'react';

const AssetContext = createContext(null);

export const AssetProvider = ({ children }) => {
  const [assetRefreshSignal, setAssetRefreshSignal] = useState(0);

  const signalAssetUpdate = () => setAssetRefreshSignal((prev) => prev + 1);

  return (
    <AssetContext.Provider value={{ assetRefreshSignal, signalAssetUpdate }}>
      {children}
    </AssetContext.Provider>
  );
};

export const useAssets = () => {
  const context = useContext(AssetContext);
  if (!context) {
    throw new Error('useAssets must be used within an AssetProvider');
  }
  return context;
};
