// Information extracted from the QR code by Gemini
export interface ExtractedRecord {
  recordType: string;
  fullName: string;
  idNumber: string;
  position: string;
  issueDate: string;
  details?: { key: string; value: string }[];
}

// The final record stored in the company's file
export interface FileRecord {
  id: string; // a unique id for the list
  data: ExtractedRecord;
  verifiedByEmployee: string;
  verifiedForInstitution: string;
  verifiedAt: string; // ISO date string
}
