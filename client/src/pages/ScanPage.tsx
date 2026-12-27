import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { QrCode, Search, RefreshCw } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { Customer } from '../types/api';

export const ScanPage: React.FC = () => {
  const navigate = useNavigate();
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const [status, setStatus] = useState('Point camera at customer QR code...');
  const [error, setError] = useState<string | null>(null);
  const [manualId, setManualId] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    apiFetch<Customer[]>('/api/customers')
      .then(setCustomers)
      .catch(() => {});
  }, []);

  const lookupCustomer = async (customerIdString: string) => {
    setError(null);
    setStatus('Verifying customer...');
    try {
      const res = await apiFetch<{ customerId: string }>('/api/transactions/scan', {
        method: 'POST',
        body: JSON.stringify({ customerIdString }),
      });
      navigate(`/customers/${res.customerId}`);
    } catch (err: any) {
      setError(err.message || 'Customer not found for scanned QR code.');
      setStatus('Scan failed');
    }
  };

  const startScanner = () => {
    setError(null);
    setStatus('Initializing camera...');
    if (scannerRef.current) {
      scannerRef.current.clear().catch(() => {});
    }
    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      { fps: 10, qrbox: { width: 240, height: 240 } },
      false
    );
    scanner.render(
      async (decodedText) => {
        await scanner.clear().catch(() => {});
        await lookupCustomer(decodedText);
      },
      () => {
        setStatus('Scanning... hold QR steady');
      }
    );
    scannerRef.current = scanner;
  };

  useEffect(() => {
    startScanner();
    return () => {
      scannerRef.current?.clear().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center">
        <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-3">
          <QrCode className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Scan Customer QR Card</h1>
        <p className="text-sm text-slate-500 mt-1">{status}</p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={startScanner}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs">
        <div id="qr-reader" className="rounded-2xl overflow-hidden" />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        <h2 className="text-sm font-bold text-slate-900">Or Select / Enter Customer Manually</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (manualId.trim()) lookupCustomer(manualId.trim());
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={manualId}
              onChange={(e) => setManualId(e.target.value)}
              placeholder="Paste Customer GUID..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer">
            Open
          </button>
        </form>

        {customers.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {customers.slice(0, 8).map((c) => (
              <button
                key={c.id}
                onClick={() => navigate(`/customers/${c.id}`)}
                className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-xs font-medium cursor-pointer"
              >
                {c.fullName}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
