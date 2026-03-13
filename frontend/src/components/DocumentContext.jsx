import React, { createContext, useContext, useState, useCallback } from 'react';

const DocumentContext = createContext(null);
export const useDocument = () => useContext(DocumentContext);

/**
 * Shared document state that flows through the entire pipeline:
 * Upload → Classification → Validation → Declaration → Duty → Carbon → Sanctions
 *
 * documentList: array of extracted documents from Upload (supports batch)
 * documentData: the first document in the list (for backwards compatibility)
 * classificationResults: HS codes assigned by Classification page
 * validationResult: result from Validation page
 * declarationResult: result from Declaration page
 */
export function DocumentProvider({ children }) {
  const [documentList, setDocumentList] = useState([]);
  const [classificationResults, setClassificationResults] = useState(null);
  const [validationResult, setValidationResult] = useState(null);
  const [declarationResult, setDeclarationResult] = useState(null);

  const documentData = documentList.length > 0 ? documentList[0] : null;

  /**
   * Save extracted document data (called from Upload page)
   * Can accept a single document object or an array of documents for batch processing
   */
  const saveDocument = useCallback((data) => {
    if (Array.isArray(data)) {
      setDocumentList(data);
    } else {
      setDocumentList(data ? [data] : []);
    }
    // Reset downstream results when new documents are uploaded
    setClassificationResults(null);
    setValidationResult(null);
    setDeclarationResult(null);
  }, []);

  /**
   * Save classification results (called from Classification page)
   */
  const saveClassification = useCallback((results) => {
    setClassificationResults(results);
  }, []);

  /**
   * Save validation result
   */
  const saveValidation = useCallback((result) => {
    setValidationResult(result);
  }, []);

  /**
   * Save declaration result
   */
  const saveDeclaration = useCallback((result) => {
    setDeclarationResult(result);
  }, []);

  /**
   * Helper: Build a consolidated document payload for Validation/Declaration
   * Combines all items and picks primary document headers from the first document.
   */
  const getDocumentPayload = useCallback(() => {
    if (!documentList.length) return null;
    const primaryDoc = documentList[0];
    
    // Combine all items from all documents
    let combinedItems = [];
    let itemCounter = 1;
    documentList.forEach(d => {
      (d.items || []).forEach(item => {
        combinedItems.push({
          item_number: itemCounter++,
          description: item.description || '',
          quantity: item.quantity || 0,
          unit: item.unit || 'PCS',
          unit_value: item.unit_value || 0,
          total_value: item.total_value || 0,
          weight_kg: item.weight_kg || 0,
          origin_country: item.origin_country || d.exporter_country || primaryDoc.exporter_country || 'CN',
          material: item.material || '',
          currency: item.currency || d.currency || primaryDoc.currency || 'USD',
          source_invoice: d.invoice_number || 'Unknown'
        });
      });
    });

    // Sum values
    const combinedTotalValue = documentList.reduce((acc, d) => acc + (d.total_value || 0), 0);
    const combinedTotalWeight = documentList.reduce((acc, d) => acc + (d.total_weight_kg || 0), 0);
    
    // Return a consolidated pseudo-document that represents the entire manifest
    return {
      document_type: primaryDoc.document_type || 'commercial_invoice',
      invoice_number: documentList.length > 1 ? `BATCH-${documentList.length}-FILES` : (primaryDoc.invoice_number || ''),
      invoice_date: primaryDoc.invoice_date || '',
      exporter_name: primaryDoc.exporter_name || '',
      exporter_address: primaryDoc.exporter_address || '',
      exporter_country: primaryDoc.exporter_country || '',
      importer_name: primaryDoc.importer_name || '',
      importer_address: primaryDoc.importer_address || '',
      importer_country: primaryDoc.importer_country || '',
      incoterm: primaryDoc.incoterm || 'FOB',
      currency: primaryDoc.currency || 'USD',
      total_value: combinedTotalValue,
      total_weight_kg: combinedTotalWeight,
      destination_country: primaryDoc.importer_country || 'US',
      transport_mode: primaryDoc.transport_mode || 'SEA',
      items: combinedItems,
    };
  }, [documentList]);

  /**
   * Helper: Get item descriptions for Classification (aggregated across all documents)
   */
  const getItemDescriptions = useCallback(() => {
    if (!documentList.length) return [];
    return documentList.flatMap(d => (d.items || []).map(i => i.description).filter(Boolean));
  }, [documentList]);

  /**
   * Helper: Get party names for Sanctions screening (aggregated)
   */
  const getPartyNames = useCallback(() => {
    if (!documentList.length) return [];
    const nameSet = new Set();
    documentList.forEach(d => {
      if (d.exporter_name) nameSet.add(d.exporter_name);
      if (d.importer_name) nameSet.add(d.importer_name);
      if (d.consignee_name) nameSet.add(d.consignee_name);
      if (d.notify_party) nameSet.add(d.notify_party);
    });
    return Array.from(nameSet);
  }, [documentList]);

  /**
   * Helper: Get items for Duty Estimator (aggregated across all documents)
   */
  const getDutyItems = useCallback(() => {
    if (!documentList.length) return [];
    return documentList.flatMap(d => (d.items || []).map(item => ({
      description: item.description || '',
      hs_code: item.hs_code || '',
      declared_value: item.total_value || 0,
      source_invoice: d.invoice_number || 'Unknown',
    })));
  }, [documentList]);

  const value = {
    documentList, documentData, classificationResults, validationResult, declarationResult,
    saveDocument, saveClassification, saveValidation, saveDeclaration,
    getDocumentPayload, getItemDescriptions, getPartyNames, getDutyItems,
  };

  return (
    <DocumentContext.Provider value={value}>
      {children}
    </DocumentContext.Provider>
  );
}
