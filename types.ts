// Information about a single document within the QR payload
export interface DocumentInfo {
  name: string;
  url: string;
  type: 'ID' | 'Proof of Address' | 'Birth Certificate' | 'Other';
}

// The structure of the JSON data expected from the QR code
export interface QrDataPayload {
  fullName: string;
  personalId: string;
  documents: DocumentInfo[];
}

// The final record stored after processing
export interface ProcessingLog {
  id: string; // a unique id for the list
  payload: QrDataPayload;
  summary: string;
  processedBy: string;
  processedAt: string; // ISO date string
  institution: string;
}
