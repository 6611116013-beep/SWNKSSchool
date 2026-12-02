import React, { useState } from 'react';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import { DISASTER_INFO } from '../data/missions';
import { DisasterType, TerrainType } from '../types/game';
import { decodeMapCode, encodeMapCode } from '../utils/mapCode';

interface ShareCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  terrainGrid: TerrainType[][];
  disaster: DisasterType;
  onImportMap: (terrainGrid: TerrainType[][], disaster: DisasterType) => void;
}

export const ShareCodeModal: React.FC<ShareCodeModalProps> = ({
  isOpen,
  onClose,
  terrainGrid,
  disaster,
  onImportMap,
}) => {
  const [generatedCode, setGeneratedCode] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [friendCode, setFriendCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleGenerate = () => {
    const code = encodeMapCode(terrainGrid, disaster);
    setGeneratedCode(code);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!generatedCode) return;
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard blocked
    }
  };

  const handleLoadFriend = (e: React.FormEvent) => {
    e.preventDefault();
    const res = decodeMapCode(friendCode);
    if (res.ok === false) {
      setErrorMsg(res.error);
      return;
    }
    setErrorMsg('');
    onImportMap(res.terrainGrid, res.disaster);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-sky-600" />
            <h2 id="share-modal-title" className="text-base font-bold text-slate-900">
              ส่งโจทย์แผนที่ให้เพื่อน / โหลดแผนที่เพื่อน
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-6">
          {/* Section 1: Generate Code */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              1. สร้างรหัสแผนที่ของคุณส่งให้เพื่อน
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              แปลงภูมิประเทศ 64 ช่องและภัยพิบัติ ({DISASTER_INFO[disaster].shortName})
              เป็นโค้ดข้อความสั้นๆ โดยไม่ต้องใช้อินเทอร์เน็ตหรือฐานข้อมูล
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleGenerate}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                สร้างรหัสแผนที่
              </button>
              {generatedCode && (
                <div className="flex-1 flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 min-w-0">
                  <code className="font-mono-code text-xs text-slate-800 truncate flex-1">
                    {generatedCode}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        คัดลอกแล้ว
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        คัดลอก
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* Section 2: Import Friend's Code */}
          <form onSubmit={handleLoadFriend}>
            <h3 className="text-sm font-semibold text-slate-900">
              2. ใส่รหัสแผนที่เพื่อนเพื่อรับคำท้า
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              วางรหัสที่ขึ้นต้นด้วย <span className="font-mono-code">DRC1-...</span>{' '}
              เพื่อโหลดภูมิประเทศของเพื่อนมาลองวางผังป้องกัน
            </p>
            <div className="mt-3 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={friendCode}
                onChange={(e) => {
                  setFriendCode(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="เช่น DRC1-2-M4F4..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-code text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                โหลดแผนที่เพื่อน
              </button>
            </div>
            {errorMsg && (
              <p className="mt-2 text-xs text-rose-600 font-medium">{errorMsg}</p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
