
import React, { useState, useCallback } from 'react';
import { summarizeDocumentPayload } from './services/geminiService';
import type { QrDataPayload, ProcessingLog, DocumentInfo } from './types';
import QrScanner from './components/QrScanner';
import { QrCodeIcon, LockIcon, UserIcon, BuildingIcon, LogoutIcon, HistoryIcon, SparklesIcon, DocumentIcon, DownloadIcon } from './components/icons';

type UserSession = {
  institutionName: string;
  employeeName: string;
};

// --- Login Screen Component ---
const LoginScreen = ({ onLogin }: { onLogin: (session: UserSession) => void }) => {
    const [institutionName, setInstitutionName] = useState('');
    const [employeeName, setEmployeeName] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (institutionName.trim() && employeeName.trim()) {
            onLogin({ institutionName, employeeName });
        }
    };
    
    const handleTestLogin = () => {
        onLogin({ institutionName: 'City Hall', employeeName: 'Demo Agent' });
    };

    return (
        <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4 font-sans">
            <div className="w-full max-w-md">
                <header className="text-center mb-8">
                    <div className="flex items-center justify-center gap-3 mb-2">
                        <LockIcon className="w-8 h-8 text-blue-400" />
                        <h1 className="text-4xl font-bold text-gray-100">Secure Verifier</h1>
                    </div>
                    <p className="text-gray-400">
                        Log in to begin processing secure documents.
                    </p>
                </header>
                <main className="bg-gray-800 rounded-lg shadow-2xl p-8">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="relative">
                            <BuildingIcon className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={institutionName}
                                onChange={(e) => setInstitutionName(e.target.value)}
                                placeholder="Institution Name"
                                required
                                className="w-full pl-10 pr-3 py-2 bg-gray-700 text-gray-200 border-2 border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                            />
                        </div>
                        <div className="relative">
                             <UserIcon className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={employeeName}
                                onChange={(e) => setEmployeeName(e.target.value)}
                                placeholder="Agent Name"
                                required
                                className="w-full pl-10 pr-3 py-2 bg-gray-700 text-gray-200 border-2 border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                            />
                        </div>
                        <button
                            type="submit"
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg transition-colors disabled:bg-blue-800 disabled:cursor-not-allowed"
                        >
                            Log In
                        </button>
                    </form>
                    <div className="text-center mt-6">
                        <button
                            onClick={handleTestLogin}
                            className="text-sm text-gray-400 hover:text-blue-400 underline transition-colors"
                        >
                            Or, use a test account for a quick demo
                        </button>
                    </div>
                </main>
            </div>
        </div>
    );
};

type ActiveTab = 'scan' | 'history';

type TabButtonProps = {
    tabName: ActiveTab;
    currentTab: ActiveTab;
    setTab: (tab: ActiveTab) => void;
    children: React.ReactNode;
    onActivate: () => void;
};

// FIX: Moved TabButton component outside of Dashboard to prevent re-definition on each render and fix type inference issues.
// FIX: Explicitly type as React.FC to resolve type inference issue for props.
const TabButton: React.FC<TabButtonProps> = ({ tabName, currentTab, setTab, children, onActivate }) => (
    <button onClick={() => { setTab(tabName); onActivate(); }} className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-t-lg transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 ${currentTab === tabName ? 'bg-gray-800 text-white border-b-2 border-blue-500' : 'bg-gray-900 text-gray-400 hover:bg-gray-700'}`}>
        {children}
    </button>
);


// --- Dashboard Component ---
const Dashboard = ({ userSession, onLogout }: { userSession: UserSession; onLogout: () => void; }) => {
    const [activeTab, setActiveTab] = useState<ActiveTab>('scan');
    const [isScanning, setIsScanning] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [qrPayload, setQrPayload] = useState<QrDataPayload | null>(null);
    const [aiSummary, setAiSummary] = useState<string | null>(null);
    const [processingLogs, setProcessingLogs] = useState<ProcessingLog[]>([]);

    const handleScanSuccess = useCallback(async (decodedText: string) => {
        setIsScanning(false);
        setIsLoading(true);
        setError(null);
        setQrPayload(null);
        setAiSummary(null);
        try {
            // 1. Parse the QR code text as JSON
            const payload: QrDataPayload = JSON.parse(decodedText);
            
            // 2. Robust validation of the parsed data
            if (!payload.fullName || typeof payload.fullName !== 'string' || payload.fullName.trim() === '') {
                throw new Error("Invalid QR data: 'fullName' is missing or empty.");
            }
            if (!payload.personalId || typeof payload.personalId !== 'string' || payload.personalId.trim() === '') {
                throw new Error("Invalid QR data: 'personalId' is missing or empty.");
            }
            if (!Array.isArray(payload.documents) || payload.documents.length === 0) {
                throw new Error("Invalid QR data: 'documents' array is missing or empty.");
            }

            // Validate each document within the array
            for (const doc of payload.documents) {
                if (!doc.name || typeof doc.name !== 'string' || doc.name.trim() === '') {
                    throw new Error("Invalid document found: 'name' is missing or empty.");
                }

                const validTypes: DocumentInfo['type'][] = ['ID', 'Proof of Address', 'Birth Certificate', 'Other'];
                if (!doc.type || !validTypes.includes(doc.type)) {
                    throw new Error(`Invalid document type for "${doc.name}". Must be one of: ${validTypes.join(', ')}.`);
                }

                if (!doc.url || typeof doc.url !== 'string') {
                    throw new Error(`Invalid URL for document "${doc.name}": URL is missing.`);
                }
                try {
                    // Check if the URL is well-formed
                    new URL(doc.url);
                } catch (_) {
                    throw new Error(`Invalid URL for document "${doc.name}": The URL format is incorrect.`);
                }
            }

            setQrPayload(payload);

            // 3. Call Gemini to summarize the payload
            const summary = await summarizeDocumentPayload(payload);
            setAiSummary(summary);
        } catch (err) {
            if (err instanceof SyntaxError) {
                setError("Failed to read QR code: The data is not in the correct JSON format.");
            } else {
                setError(err instanceof Error ? err.message : 'An unknown error occurred.');
            }
        } finally {
            setIsLoading(false);
        }
    }, []);
    
    const handleLogTransaction = () => {
        if (!qrPayload || !aiSummary) return;
        const newLog: ProcessingLog = {
            id: new Date().toISOString(),
            payload: qrPayload,
            summary: aiSummary,
            processedBy: userSession.employeeName,
            institution: userSession.institutionName,
            processedAt: new Date().toISOString(),
        };
        setProcessingLogs(prev => [newLog, ...prev]);
        setQrPayload(null);
        setAiSummary(null);
        setActiveTab('history');
    };
    
    const resetState = () => {
        setError(null);
        setQrPayload(null);
        setAiSummary(null);
        setIsLoading(false);
        setIsScanning(false);
    }

    const renderContent = () => {
        if (isScanning) {
            return <QrScanner onScanSuccess={handleScanSuccess} onScanStop={() => setIsScanning(false)} />;
        }
        if (isLoading) {
            return <div className="flex flex-col items-center justify-center text-center p-8"><div className="w-8 h-8 border-4 border-t-transparent border-blue-400 rounded-full animate-spin"></div><p className="mt-4 text-gray-300">Processing and summarizing documents with AI...</p></div>;
        }
        if (error) {
            return <div className="p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-lg"><strong>Error:</strong> {error}</div>;
        }
        if (qrPayload && aiSummary) {
            return <DocumentViewer payload={qrPayload} summary={aiSummary} onConfirm={handleLogTransaction} onCancel={() => { setQrPayload(null); setAiSummary(null); }} />;
        }
        if (activeTab === 'scan') {
            return (
                 <div className="text-center p-8">
                    <h2 className="text-xl font-semibold text-gray-200 mb-4">Ready to Process Documents</h2>
                    <p className="text-gray-400 mb-6">Scan a personal document QR code to begin.</p>
                    <button onClick={() => { setIsScanning(true); setError(null); }} className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors">
                        <QrCodeIcon className="w-6 h-6" />
                        <span>Scan Document QR</span>
                    </button>
                </div>
            );
        }
        if (activeTab === 'history') {
            return <ProcessingHistory logs={processingLogs} />;
        }
    };
    
    return (
        <div className="min-h-screen bg-gray-900 flex flex-col items-center p-4 font-sans">
            <div className="w-full max-w-3xl mx-auto">
                <header className="flex justify-between items-center mb-6 p-4 bg-gray-800 rounded-lg shadow-md">
                     <div className="text-sm text-gray-300">
                        <div className="flex items-center gap-2 font-semibold"><BuildingIcon className="w-4 h-4 text-gray-400"/> {userSession.institutionName}</div>
                        <div className="flex items-center gap-2"><UserIcon className="w-4 h-4 text-gray-400"/> {userSession.employeeName}</div>
                    </div>
                    <button onClick={onLogout} className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"><LogoutIcon className="w-5 h-5"/> Logout</button>
                </header>

                <main className="bg-gray-800 rounded-lg shadow-2xl overflow-hidden">
                    <div className="flex">
                        {/* FIX: Pass onActivate prop to TabButton to handle state reset on click. */}
                        <TabButton tabName="scan" currentTab={activeTab} setTab={setActiveTab} onActivate={resetState}><QrCodeIcon className="w-5 h-5"/> Scan QR</TabButton>
                        <TabButton tabName="history" currentTab={activeTab} setTab={setActiveTab} onActivate={resetState}><HistoryIcon className="w-5 h-5"/> History ({processingLogs.length})</TabButton>
                    </div>
                    <div className="p-6">
                       {renderContent()}
                    </div>
                </main>
                 <footer className="text-center mt-12 text-gray-600 text-sm">
                    <p>&copy; {new Date().getFullYear()} Secure Document Verifier.</p>
                </footer>
            </div>
        </div>
    );
};

const DocumentViewer = ({ payload, summary, onConfirm, onCancel }: { payload: QrDataPayload, summary: string, onConfirm: () => void, onCancel: () => void }) => (
    <div className="bg-gray-900 rounded-lg p-6 animate-fade-in">
        <h2 className="text-2xl font-bold mb-2 text-gray-100">{payload.fullName}</h2>
        <p className="text-sm text-gray-400 mb-4">ID: {payload.personalId}</p>

        <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 mb-6">
            <h3 className="text-lg font-semibold text-blue-400 flex items-center gap-2 mb-2">
                <SparklesIcon className="w-5 h-5" />
                AI Summary
            </h3>
            <p className="text-gray-300">{summary}</p>
        </div>

        <div>
            <h3 className="text-lg font-semibold text-gray-200 mb-3">Documents Provided</h3>
            <ul className="space-y-2">
                {payload.documents.map(doc => (
                    <li key={doc.name} className="flex items-center justify-between bg-gray-800 p-3 rounded-md">
                        <div className="flex items-center gap-3">
                            <DocumentIcon className="w-5 h-5 text-gray-400" />
                            <span className="text-gray-200">{doc.name}</span>
                        </div>
                        <div className="flex items-center gap-4">
                            <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-blue-400 hover:text-blue-300 hover:underline">
                                View
                            </a>
                            <a href={doc.url} download={doc.name} className="inline-flex items-center gap-1.5 text-sm font-medium text-green-400 hover:text-green-300 hover:underline">
                                <DownloadIcon className="w-4 h-4"/>
                                Download
                            </a>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
        
        <div className="mt-8 flex gap-4">
            <button onClick={onConfirm} className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">Log Transaction & Finish</button>
            <button onClick={onCancel} className="flex-1 bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">Cancel</button>
        </div>
    </div>
);


const ProcessingHistory = ({ logs }: { logs: ProcessingLog[] }) => (
    <div>
        <h2 className="text-2xl font-bold mb-4 text-gray-100">Processing History</h2>
        {logs.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
                <HistoryIcon className="w-12 h-12 mx-auto mb-2"/>
                <p>No transactions have been logged yet.</p>
            </div>
        ) : (
            <div className="space-y-4">
                {logs.map(log => (
                    <div key={log.id} className="bg-gray-900 p-4 rounded-lg animate-fade-in">
                        <div className="flex justify-between items-start">
                             <div>
                                <p className="font-bold text-blue-400">{log.payload.fullName}</p>
                                <p className="text-sm text-gray-300">ID: {log.payload.personalId}</p>
                                <p className="text-sm text-gray-400 mt-1">{log.payload.documents.length} documents processed</p>
                            </div>
                            <div className="text-right text-xs text-gray-500">
                                <p>Processed by: {log.processedBy}</p>
                                <p>{new Date(log.processedAt).toLocaleString()}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        )}
    </div>
);


// --- Main App Component ---
export default function App() {
  const [userSession, setUserSession] = useState<UserSession | null>(null);

  const handleLogin = (session: UserSession) => {
    setUserSession(session);
  };

  const handleLogout = () => {
    setUserSession(null);
  };

  return userSession ? <Dashboard userSession={userSession} onLogout={handleLogout} /> : <LoginScreen onLogin={handleLogin} />;
}

// Add animation keyframes
const style = document.createElement('style');
style.innerHTML = `
@keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
}
.animate-fade-in {
    animation: fadeIn 0.5s ease-out forwards;
}
`;
document.head.appendChild(style);