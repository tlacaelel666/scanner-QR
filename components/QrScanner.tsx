import React, { useEffect, useRef } from 'react';
import type { Html5Qrcode } from 'html5-qrcode';

declare global {
    interface Window {
        Html5Qrcode: typeof Html5Qrcode;
    }
}

interface QrScannerProps {
  onScanSuccess: (decodedText: string, decodedResult: unknown) => void;
  onScanStop: () => void;
}

const QrScanner: React.FC<QrScannerProps> = ({ onScanSuccess, onScanStop }) => {
  const scannerRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    if (!window.Html5Qrcode) {
        console.error("html5-qrcode library not loaded.");
        return;
    }
    
    const html5QrCode = new window.Html5Qrcode("qr-reader");
    scannerRef.current = html5QrCode;
    
    const config = { fps: 10, qrbox: { width: 250, height: 250 } };

    html5QrCode.start(
        { facingMode: "environment" },
        config,
        onScanSuccess,
        (errorMessage) => {
            // handle scan error, usually we can ignore this.
        }
    ).catch((err) => {
        console.error("Unable to start scanning.", err);
    });

    return () => {
        if (scannerRef.current && scannerRef.current.isScanning) {
            scannerRef.current.stop().then(() => {
                console.log("QR Code scanning stopped.");
            }).catch(err => {
                console.error("Failed to stop QR Code scanner.", err);
            });
        }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="w-full max-w-md mx-auto relative">
      <div id="qr-reader" className="w-full rounded-lg border-2 border-dashed border-gray-600"></div>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[250px] h-[250px] border-4 border-blue-500 rounded-lg shadow-lg bg-black bg-opacity-25 animate-pulse"></div>
      </div>
      <button
        onClick={onScanStop}
        className="mt-4 w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
      >
        Cancel
      </button>
    </div>
  );
};

export default QrScanner;
