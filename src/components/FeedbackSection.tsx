import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Moon,
  ShieldAlert,
} from 'lucide-react';
import { DISASTER_INFO } from '../data/missions';
import {
  DisasterType,
  GridCell,
  SimulationResult,
  TimeOfDay,
} from '../types/game';
import { downloadCommunityPng } from '../utils/exportPng';

interface FeedbackSectionProps {
  modeTitle: string;
  disaster: DisasterType;
  timeOfDay: TimeOfDay;
  grid: GridCell[][];
  simulation: SimulationResult | null;
}

export const FeedbackSection: React.FC<FeedbackSectionProps> = ({
  modeTitle,
  disaster,
  timeOfDay,
  grid,
  simulation,
}) => {
  const [studentName, setStudentName] = useState('');
  const [studentNumber, setStudentNumber] = useState('');
  const [studentClass, setStudentClass] = useState('ป.6');
  const [reflectionText, setReflectionText] = useState('');

  const handleDownload = () => {
    downloadCommunityPng({
      studentName,
      studentNumber,
      studentClass,
      reflectionText,
      modeTitle,
      disaster,
      timeOfDay,
      grid,
      simulation,
    });
  };

  const safeCount = simulation ? simulation.outcomes.filter((o) => o.safe).length : 0;
  const totalBuildings = simulation ? simulation.outcomes.length : 0;

  return (
    <section
      aria-label="ผลการวิเคราะห์และสะท้อนคิด"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
    >
      {/* Left: Geographical Analytical Feedback */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                ผลการวิเคราะห์ความสัมพันธ์ทางภูมิศาสตร์
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {modeTitle} · ภัยทดสอบ: {DISASTER_INFO[disaster].name}
              </p>
            </div>

            {simulation ? (
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-xs text-slate-500">คะแนนความปลอดภัย</div>
                  <div
                    className={`text-2xl font-bold tabular-nums leading-tight ${
                      simulation.score >= 75
                        ? 'text-emerald-600'
                        : simulation.score >= 50
                        ? 'text-amber-600'
                        : 'text-rose-600'
                    }`}
                  >
                    {simulation.score} / 100
                  </div>
                </div>
              </div>
            ) : (
              <span className="text-xs font-medium text-slate-500">
                กดปุ่ม &quot;จำลองภัยพิบัติ&quot; เพื่อดูผลคะแนน
              </span>
            )}
          </div>

          {!simulation ? (
            <div className="py-10 text-center text-sm text-slate-500">
              วางสิ่งปลูกสร้างและอุปกรณ์ป้องกันบนแผนที่ด้านบน แล้วกด{' '}
              <strong className="text-slate-800">จำลองภัยพิบัติ</strong>{' '}
              เพื่อวิเคราะห์จุดปลอดภัยและจุดเสี่ยงภัยแบบเหตุและผล
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-3.5">
              {/* Outcome Summary Strip */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-700 pb-3 border-b border-slate-100 tabular-nums">
                <span className="font-semibold text-slate-900">{simulation.gradeLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  ปลอดภัย {safeCount} แห่ง
                </span>
                <span className="inline-flex items-center gap-1 text-rose-700 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  เสี่ยงภัย/เสียหาย {totalBuildings - safeCount} แห่ง
                </span>
              </div>

              {/* Nighttime specific highlight warning when triggered */}
              {simulation.nightWarningTriggered && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                  <Moon className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-bold text-amber-950">
                      คำเตือนภัยพิบัติในเวลากลางคืน
                    </div>
                    <p className="text-xs text-amber-900 mt-1 leading-relaxed">
                      ภัยพิบัติในเวลากลางคืนอันตรายกว่าปกติ
                      เพราะมองเห็นยากและชาวบ้านอาจกำลังนอนหลับ
                      ควรติดตั้งหอเตือนภัยและไฟส่องสว่างเพิ่มเติม
                    </p>
                  </div>
                </div>
              )}

              {/* Missing Requirements */}
              {simulation.missingRequirements.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  <span className="font-semibold text-slate-900">ข้อแนะนำเพิ่มเติม: </span>
                  {simulation.missingRequirements.join(' · ')}
                </div>
              )}

              {/* Cause-and-Effect Points */}
              <ul className="flex flex-col gap-2.5">
                {simulation.summaryPoints.map((pt, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm leading-relaxed"
                  >
                    {pt.type === 'positive' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                    )}
                    {pt.type === 'warning' && (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-1" />
                    )}
                    {pt.type === 'danger' && (
                      <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-1" />
                    )}
                    <div>
                      <div className="font-semibold text-slate-900">{pt.title}</div>
                      <p className="text-xs text-slate-600 mt-0.5">{pt.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Right: Student Reflection & Export PNG Worksheet */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
        <div className="flex flex-col gap-3.5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <FileText className="w-5 h-5 text-sky-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                บันทึกสะท้อนคิดและส่งงานครู
              </h2>
              <p className="text-xs text-slate-500">
                กรอกข้อมูลและคำตอบเพื่อบันทึกเป็นภาพใบงาน PNG
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-6">
              <label
                htmlFor="student-name"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                ชื่อ-นามสกุล
              </label>
              <input
                id="student-name"
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="เช่น ด.ช.ภูผา ใจดี"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div className="sm:col-span-3">
              <label
                htmlFor="student-number"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                เลขที่
              </label>
              <input
                id="student-number"
                type="text"
                value={studentNumber}
                onChange={(e) => setStudentNumber(e.target.value)}
                placeholder="12"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div className="sm:col-span-3">
              <label
                htmlFor="student-class"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                ชั้น
              </label>
              <input
                id="student-class"
                type="text"
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value)}
                placeholder="ป.6/1"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reflection-answer"
              className="block text-xs font-semibold text-slate-800 mb-1.5 leading-relaxed"
            >
              อธิบายความสัมพันธ์ระหว่างภูมิประเทศในแผนที่นี้กับวิธีป้องกันที่นักเรียนเลือกใช้
            </label>
            <textarea
              id="reflection-answer"
              rows={4}
              value={reflectionText}
              onChange={(e) => setReflectionText(e.target.value)}
              placeholder="ตัวอย่าง: เพราะด้านบนเป็นภูเขาสูงและเชิงเขาลาดชัน น้ำป่าจึงไหลลงมาเร็ว ผมจึงปลูกป่าและทำฝายชะลอน้ำบนเชิงเขา และย้ายบ้านกับศูนย์อพยพไปตั้งบนเนินสูง (+15 ม.) พร้อมติดหอเตือนภัยและไฟโซลาร์เซลล์..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownload}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          บันทึกภาพผลงาน (Download PNG)
        </button>
      </div>
    </section>
  );
};
