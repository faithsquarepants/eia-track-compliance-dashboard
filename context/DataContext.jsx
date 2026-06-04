import { createContext, useContext, useState, useCallback } from 'react';

const DataContext = createContext(null);

const EMPTY = { matSouth: null, manicaland: null, reviewSheet: null };

export function DataProvider({ children }) {
  const [uploadedFiles,  setUploadedFiles]  = useState({ ...EMPTY });
  const [cleanedFiles,   setCleanedFiles]   = useState({ ...EMPTY });
  const [confirmedFiles, setConfirmedFiles] = useState({ ...EMPTY });
  const [analysisResults, setAnalysisResults] = useState(null);
  const [signatureThreshold, setSignatureThreshold] = useState(21);

  const setUploadedFile  = useCallback((k, v) => setUploadedFiles( p => ({ ...p, [k]: v })), []);
  const setCleanedFile   = useCallback((k, v) => setCleanedFiles(  p => ({ ...p, [k]: v })), []);
  const setConfirmedFile = useCallback((k, v) => setConfirmedFiles(p => ({ ...p, [k]: v })), []);

  const clearAll = useCallback(() => {
    setUploadedFiles({ ...EMPTY });
    setCleanedFiles({ ...EMPTY });
    setConfirmedFiles({ ...EMPTY });
    setAnalysisResults(null);
  }, []);

  return (
    <DataContext.Provider value={{ uploadedFiles, setUploadedFile, cleanedFiles, setCleanedFile, confirmedFiles, setConfirmedFile, analysisResults, setAnalysisResults, signatureThreshold, setSignatureThreshold, clearAll }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() { return useContext(DataContext); }
export default DataContext;