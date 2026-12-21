"use client";

import React, { useMemo, useState } from "react";
import { Camera, Plus, X, Zap } from "lucide-react";
import { toast } from "@/lib/toast";

interface RunningAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function RunningAddModal({ isOpen, onClose, onCreated }: RunningAddModalProps) {
  const [dateStr, setDateStr] = useState(() => new Date().toISOString().split("T")[0]);
  const [distanceKm, setDistanceKm] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [calories, setCalories] = useState("");
  const [heartRateAvg, setHeartRateAvg] = useState("");
  const [cadence, setCadence] = useState("");
  const [location, setLocation] = useState("");
  const [shoes, setShoes] = useState("");
  const [weather, setWeather] = useState("맑음");
  const [memo, setMemo] = useState("");
  const [proofImageUrl, setProofImageUrl] = useState("");

  const computedPacePreview = useMemo(() => {
    const dist = parseFloat(distanceKm);
    const dur = parseFloat(durationMinutes);
    if (!dist || !dur || dist <= 0 || dur <= 0) return "-";
    const rawPace = dur / dist;
    const pMin = Math.floor(rawPace);
    const pSec = Math.round((rawPace - pMin) * 60);
    return `${pMin}'${String(pSec).padStart(2, "0")}"`;
  }, [distanceKm, durationMinutes]);

  if (!isOpen) return null;

  const handleCreateLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!distanceKm || !durationMinutes) {
      toast.error("거리(km)와 달린 시간(분)을 입력해주세요.");
      return;
    }

    try {
      const res = await fetch("/api/running", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: dateStr,
          distanceKm: parseFloat(distanceKm),
          durationMinutes: parseFloat(durationMinutes),
          pace: computedPacePreview !== "-" ? computedPacePreview : undefined,
          calories: calories ? parseInt(calories, 10) : undefined,
          heartRateAvg: heartRateAvg ? parseInt(heartRateAvg, 10) : undefined,
          cadence: cadence ? parseInt(cadence, 10) : undefined,
          location: location.trim(),
          shoes: shoes.trim(),
          weather,
          memo: memo.trim(),
          proofImageUrl: proofImageUrl.trim(),
        }),
      });

      if (res.ok) {
        toast.success("러닝 인증 및 기록이 등록되었습니다.");
        setDistanceKm("");
        setDurationMinutes("");
        setCalories("");
        setHeartRateAvg("");
        setCadence("");
        setLocation("");
        setShoes("");
        setMemo("");
        setProofImageUrl("");
        onClose();
        onCreated();
      } else {
        const err = await res.json();
        toast.error(err.error || "기록 등록에 실패했습니다.");
      }
    } catch {
      toast.error("서버 통신 오류가 발생했습니다.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl w-full max-w-lg p-5 sm:p-6 max-h-[90vh] overflow-y-auto custom-sidebar-scroll">
        <div className="flex items-center justify-between pb-3.5 border-b border-outline-variant">
          <div>
            <h3 className="ui-section-title text-on-surface">러닝 기록 등록</h3>
            <p className="ui-caption text-on-surface-variant">
              기록을 저장하면 페이스 기준 코치 피드백이 함께 생성됩니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleCreateLog} className="flex flex-col gap-4 mt-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                러닝 일자 <span className="text-primary">*</span>
              </label>
              <input
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                required
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-xs text-on-surface focus:outline-hidden focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">날씨</label>
              <select
                value={weather}
                onChange={(e) => setWeather(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-xs text-on-surface focus:outline-hidden focus:border-primary"
              >
                <option value="맑음">맑음</option>
                <option value="구름조금">구름조금</option>
                <option value="흐림">흐림</option>
                <option value="비">비</option>
                <option value="실내트레드밀">실내 트레드밀</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                달린 거리 (km) <span className="text-primary">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="예: 5.2"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                required
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:border-primary font-mono font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                달린 시간 (분) <span className="text-primary">*</span>
              </label>
              <input
                type="number"
                step="0.1"
                placeholder="예: 28.5"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                required
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:border-primary font-mono font-semibold"
              />
            </div>
          </div>

          <div className="px-3 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between">
            <span className="text-xs font-semibold text-on-surface flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-primary" />
              실시간 환산 페이스
            </span>
            <span className="text-sm font-bold text-primary font-mono tabular-nums">
              {computedPacePreview} /km
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-on-surface mb-1">
                소모 칼로리 (kcal)
              </label>
              <input
                type="number"
                placeholder="자동 계산"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-2.5 py-2 text-xs text-on-surface font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-on-surface mb-1">
                평균 심박수 (bpm)
              </label>
              <input
                type="number"
                placeholder="예: 154"
                value={heartRateAvg}
                onChange={(e) => setHeartRateAvg(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-2.5 py-2 text-xs text-on-surface font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-on-surface mb-1">
                케이던스 (spm)
              </label>
              <input
                type="number"
                placeholder="예: 172"
                value={cadence}
                onChange={(e) => setCadence(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-2.5 py-2 text-xs text-on-surface font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                러닝 코스 / 장소
              </label>
              <input
                type="text"
                placeholder="예: 한강 반포지구, 올림픽공원"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-xs text-on-surface placeholder:text-on-surface-variant"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                착용 러닝화
              </label>
              <input
                type="text"
                placeholder="예: 나이키 베이퍼플라이"
                value={shoes}
                onChange={(e) => setShoes(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-xs text-on-surface placeholder:text-on-surface-variant"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              달리기 인증 사진 URL (선택)
            </label>
            <div className="relative">
              <Camera className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
              <input
                type="url"
                placeholder="스마트워치 / GPS 코스 인증 이미지 링크"
                value={proofImageUrl}
                onChange={(e) => setProofImageUrl(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-9 pr-3 py-2 text-xs text-on-surface placeholder:text-on-surface-variant"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              러닝 소감 및 컨디션 메모
            </label>
            <textarea
              rows={2}
              placeholder="오늘의 호흡, 다리 피로도, 기분 등을 자유롭게 적어보세요."
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-xs text-on-surface placeholder:text-on-surface-variant resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="ui-button px-4 py-2 rounded-lg border border-outline-variant text-on-surface-variant hover:bg-surface-container text-xs cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="ui-button px-5 py-2 rounded-lg bg-primary text-on-primary text-xs hover:opacity-90 cursor-pointer flex items-center gap-1.5"
            >
              <Plus size={14} />
              기록 저장
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
