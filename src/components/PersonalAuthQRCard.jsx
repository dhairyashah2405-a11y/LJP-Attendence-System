import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { QrCode, Download, Copy, Check } from 'lucide-react';
import { buildUserAuthQrToken } from '../context/AppContext';

/**
 * Displays a user's personal Sign-In QR Pass with PNG download and token copy.
 * Used both right after Sign Up and inside Profile Overview.
 */
export const PersonalAuthQRCard = ({ user, dark = false, compact = false }) => {
  const canvasRef = useRef(null);
  const [copied, setCopied] = useState(false);

  const qrToken = buildUserAuthQrToken(user);

  useEffect(() => {
    if (canvasRef.current && qrToken) {
      QRCode.toCanvas(
        canvasRef.current,
        qrToken,
        {
          width: compact ? 148 : 180,
          margin: 2,
          color: {
            dark: '#0f172a',
            light: '#ffffff'
          }
        },
        (error) => {
          if (error) console.error('Personal QR Render Error:', error);
        }
      );
    }
  }, [qrToken, compact]);

  const handleCopy = () => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(qrToken).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `LJP_SignIn_QR_${user?.rollNo || user?.name || 'Pass'}.png`;
    a.click();
  };

  return (
    <div
      className={`rounded-2xl border p-4 space-y-3 ${
        dark
          ? 'bg-slate-950/80 border-slate-800 text-slate-100'
          : 'bg-slate-50 border-slate-200 text-slate-900'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 rounded-lg bg-indigo-500/15 text-indigo-500 shrink-0">
            <QrCode className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold truncate">Personal Sign-In QR Pass</p>
            <p className={`text-[11px] truncate ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
              Scan on the Sign In screen anytime
            </p>
          </div>
        </div>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 shrink-0">
          Active
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="p-2 bg-white rounded-2xl border border-slate-200 shadow-xs shrink-0">
          <canvas ref={canvasRef} className="rounded-lg block max-w-full h-auto" />
        </div>

        <div className="flex-1 w-full space-y-2 text-center sm:text-left min-w-0">
          <div>
            <span className={`text-[10px] uppercase tracking-wider font-bold block ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
              Pass Token
            </span>
            <p
              className={`font-mono text-xs font-bold break-all mt-0.5 px-2.5 py-1.5 rounded-xl border ${
                dark
                  ? 'bg-slate-900 border-slate-800 text-cyan-300'
                  : 'bg-white border-slate-200 text-indigo-700'
              }`}
            >
              {qrToken}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
            <button
              type="button"
              onClick={handleDownload}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save QR PNG</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer border transition-colors ${
                dark
                  ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                  : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy Token'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
