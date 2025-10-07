
import React, { useState, useCallback, useMemo } from 'react';
import { verifyRecordFromText } from './services/geminiService';
import type { ExtractedRecord, FileRecord } from './types';
import QrScanner from './components/QrScanner';
import { QrCodeIcon, LockIcon, ScanIcon, UserIcon, BuildingIcon, LogoutIcon, HistoryIcon } from './components/icons';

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
        onLogin({ institutionName: 'Test Corporation', employeeName: 'Demo User' });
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
                        Please log in to your institutional account.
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
                                placeholder="Employee Name"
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


// --- Dashboard Component ---
const Dashboard = ({ userSession, onLogout }: { userSession: UserSession; onLogout: () => void; }) => {
    type ActiveTab = 'scan' | 'records';
    const [activeTab, setActiveTab] = useState<ActiveTab>('scan');
    const [isScanning, setIsScanning] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [scanResult, setScanResult] = useState<ExtractedRecord | null>(null);
    const [fileRecords, setFileRecords] = useState<FileRecord[]>([]);

    const handleScanSuccess = useCallback(async (decodedText: string) => {
        setIsScanning(false);
        setIsLoading(true);
        setError(null);
        setScanResult(null);
        try {
            const result = await verifyRecordFromText(decodedText);
            setScanResult(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    }, []);
    
    const handleConfirmRecord = () => {
        if (!scanResult) return;
        const newRecord: FileRecord = {
            id: new Date().toISOString(),
            data: scanResult,
            verifiedByEmployee: userSession.employeeName,
            verifiedForInstitution: userSession.institutionName,
            verifiedAt: new Date().toISOString(),
        };
        setFileRecords(prev => [newRecord, ...prev]);
        setScanResult(null);
        setActiveTab('records');
    };

    const TabButton = ({ tabName, currentTab, setTab, children }: { tabName: ActiveTab, currentTab: ActiveTab, setTab: (tab: ActiveTab) => void, children: React.ReactNode }) => (
        <button onClick={() => setTab(tabName)} className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-t-lg transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 ${activeTab === tabName ? 'bg-gray-800 text-white border-b-2 border-blue-500' : 'bg-gray-900 text-gray-400 hover:bg-gray-700'}`}>
            {children}
        </button>
    );

    const renderContent = () => {
        if (isScanning) {
            return <QrScanner onScanSuccess={handleScanSuccess} onScanStop={() => setIsScanning(false)} />;
        }
        if (isLoading) {
            return <div className="flex flex-col items-center justify-center text-center p-8"><div className="w-8 h-8 border-4 border-t-transparent border-blue-400 rounded-full animate-spin"></div><p className="mt-4 text-gray-300">Verifying with AI...</p></div>;
        }
        if (error) {
            return <div className="p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-lg"><strong>Error:</strong> {error}</div>;
        }
        if (scanResult) {
            return <VerificationResult result={scanResult} onConfirm={handleConfirmRecord} onDiscard={() => setScanResult(null)} />;
        }
        if (activeTab === 'scan') {
            return (
                 <div className="text-center p-8">
                    <h2 className="text-xl font-semibold text-gray-200 mb-4">Ready to Verify</h2>
                    <p className="text-gray-400 mb-6">Scan an employee or asset QR code to begin the verification process.</p>
                    <button onClick={() => { setIsScanning(true); setError(null); }} className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors">
                        <QrCodeIcon className="w-6 h-6" />
                        <span>Scan QR to Verify</span>
                    </button>
                </div>
            );
        }
        if (activeTab === 'records') {
            return <RecordsFile records={fileRecords} />;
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
                        <TabButton tabName="scan" currentTab={activeTab} setTab={setActiveTab}><QrCodeIcon className="w-5 h-5"/> Verify Record</TabButton>
                        <TabButton tabName="records" currentTab={activeTab} setTab={setActiveTab}><HistoryIcon className="w-5 h-5"/> Expediente ({fileRecords.length})</TabButton>
                    </div>
                    <div className="p-6">
                       {renderContent()}
                    </div>
                </main>
                 <footer className="text-center mt-12 text-gray-600 text-sm">
                    <p>&copy; {new Date().getFullYear()} Secure Institutional Verifier.</p>
                </footer>
            </div>
        </div>
    );
};

const VerificationResult = ({ result, onConfirm, onDiscard }: { result: ExtractedRecord, onConfirm: () => void, onDiscard: () => void }) => (
    <div className="bg-gray-900 rounded-lg p-6 animate-fade-in">
        <h2 className="text-2xl font-bold mb-4 text-gray-100">Verification Result</h2>
        <div className="space-y-3">
            <div className="flex justify-between"><strong className="text-gray-400">Record Type:</strong><span className="text-blue-400 font-medium">{result.recordType}</span></div>
            <div className="flex justify-between"><strong className="text-gray-400">Full Name:</strong><span className="text-gray-200">{result.fullName}</span></div>
            <div className="flex justify-between"><strong className="text-gray-400">ID Number:</strong><span className="text-gray-200">{result.idNumber}</span></div>
            <div className="flex justify-between"><strong className="text-gray-400">Position:</strong><span className="text-gray-200">{result.position}</span></div>
            <div className="flex justify-between"><strong className="text-gray-400">Issue Date:</strong><span className="text-gray-200">{result.issueDate}</span></div>
        </div>
        <div className="mt-6 flex gap-4">
            <button onClick={onConfirm} className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">Confirm & Add to File</button>
            <button onClick={onDiscard} className="flex-1 bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">Discard</button>
        </div>
    </div>
);

const RecordsFile = ({ records }: { records: FileRecord[] }) => (
    <div>
        <h2 className="text-2xl font-bold mb-4 text-gray-100">Expediente de Registros</h2>
        {records.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
                <HistoryIcon className="w-12 h-12 mx-auto mb-2"/>
                <p>No records have been filed yet.</p>
            </div>
        ) : (
            <div className="space-y-4">
                {records.map(record => (
                    <div key={record.id} className="bg-gray-900 p-4 rounded-lg animate-fade-in">
                        <div className="flex justify-between items-start">
                             <div>
                                <p className="font-bold text-blue-400">{record.data.recordType}: <span className="text-white">{record.data.fullName}</span></p>
                                <p className="text-sm text-gray-300">ID: {record.data.idNumber}</p>
                            </div>
                            <div className="text-right text-xs text-gray-500">
                                <p>Verified by: {record.verifiedByEmployee}</p>
                                <p>{new Date(record.verifiedAt).toLocaleString()}</p>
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