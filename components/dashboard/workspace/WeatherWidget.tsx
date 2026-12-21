"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  CloudSun,
  Sun,
  Cloud,
  CloudRain,
  CloudSnow,
  RotateCw,
  Droplets,
  Wind,
  Umbrella,
} from "lucide-react";
import type { WeatherData } from "./types";

// 날씨 위젯 (대한민국 기상청 공공데이터 API 실시간 연동 - 현재 위치 기준 & 기본 대전)
export function WeatherWidget() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCity, setSelectedCity] = useState("current");

  // 도시명 기준 날씨 조회 (사용자 조작 시 호출)
  const fetchCityWeather = useCallback(async (cityKey: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/weather?city=${cityKey}`);
      if (res.ok) {
        const data = await res.json();
        setWeather(data);
      }
    } catch (e) {
      console.error("Failed to fetch weather data:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  // 현재 위치(GPS) 기반 날씨 조회 (실패 또는 거부 시 기본값 대전으로 자동 폴백)
  const fetchCurrentLocationWeather = useCallback(() => {
    setLoading(true);
    if (typeof window !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const { latitude, longitude } = pos.coords;
            const res = await fetch(`/api/weather?lat=${latitude}&lng=${longitude}`);
            if (res.ok) {
              const data = await res.json();
              setWeather(data);
              setLoading(false);
              return;
            }
          } catch (e) {
            console.warn("GPS weather fetch error, fallback to Daejeon:", e);
          }
          setSelectedCity("daejeon");
          fetchCityWeather("daejeon");
        },
        (err) => {
          console.warn("Geolocation denied or unavailable, fallback to Daejeon:", err.message);
          setSelectedCity("daejeon");
          fetchCityWeather("daejeon");
        },
        { timeout: 8000, maximumAge: 300000, enableHighAccuracy: false }
      );
    } else {
      setSelectedCity("daejeon");
      fetchCityWeather("daejeon");
    }
  }, [fetchCityWeather]);

  // 최초 진입 시 현재 위치 기준 비동기 조회 (effect 본문 내 동기 setState 회피)
  useEffect(() => {
    let ignore = false;

    const loadFallbackCity = async () => {
      try {
        const res = await fetch("/api/weather?city=daejeon");
        if (res.ok && !ignore) {
          const data = await res.json();
          setSelectedCity("daejeon");
          setWeather(data);
        }
      } catch (e) {
        console.error("Failed to fetch weather data:", e);
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    if (typeof window !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const { latitude, longitude } = pos.coords;
            const res = await fetch(`/api/weather?lat=${latitude}&lng=${longitude}`);
            if (res.ok && !ignore) {
              const data = await res.json();
              setWeather(data);
              setLoading(false);
              return;
            }
          } catch (e) {
            console.warn("GPS weather fetch error, fallback to Daejeon:", e);
          }
          await loadFallbackCity();
        },
        (err) => {
          console.warn("Geolocation denied or unavailable, fallback to Daejeon:", err.message);
          void loadFallbackCity();
        },
        { timeout: 8000, maximumAge: 300000, enableHighAccuracy: false }
      );
    } else {
      void loadFallbackCity();
    }

    return () => {
      ignore = true;
    };
  }, []);

  const handleCityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newCity = e.target.value;
    setSelectedCity(newCity);
    if (newCity === "current") {
      fetchCurrentLocationWeather();
    } else {
      fetchCityWeather(newCity);
    }
  };

  const handleRefresh = () => {
    if (selectedCity === "current") {
      fetchCurrentLocationWeather();
    } else {
      fetchCityWeather(selectedCity);
    }
  };

  const renderWeatherIcon = (status?: string, pty?: number, size = 36) => {
    if (pty === 1 || pty === 4 || status === "비" || status === "소나기") {
      return <CloudRain size={size} className="text-primary shrink-0" />;
    }
    if (pty === 2 || pty === 3 || status === "눈" || status === "비/눈") {
      return <CloudSnow size={size} className="text-primary shrink-0" />;
    }
    if (status === "흐림") {
      return <Cloud size={size} className="text-primary shrink-0" />;
    }
    if (status === "구름많음") {
      return <CloudSun size={size} className="text-primary shrink-0" />;
    }
    return <Sun size={size} className="text-primary shrink-0" />;
  };

  return (
    <div className="flex flex-col justify-between h-full space-y-2 text-on-surface">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {renderWeatherIcon(weather?.status, weather?.pty, 36)}
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold font-mono leading-none text-on-surface">
              {weather ? `${weather.temperature}°C` : "--°C"}
            </div>
            <div className="text-xs text-on-surface-variant mt-1 flex items-center gap-1.5">
              <span>
                {weather?.location || (selectedCity === "daejeon" ? "대전광역시" : "현재 위치")} ·{" "}
                {weather?.status || "맑음"}
              </span>
              {weather?.updatedAt && (
                <span className="text-[10px] text-on-surface-variant/70">
                  ({weather.updatedAt} 발표)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 도시 선택 & 새로고침 액션 */}
        <div className="flex items-center gap-1.5">
          <select
            value={selectedCity}
            onChange={handleCityChange}
            className="text-[11px] font-semibold bg-surface-container-low border border-outline-variant rounded-lg px-2 py-1 text-on-surface focus:outline-none focus:border-primary cursor-pointer"
          >
            <option value="current">현재 위치</option>
            <option value="daejeon">대전 (기본)</option>
            <option value="seoul">서울</option>
            <option value="incheon">인천</option>
            <option value="suwon">수원</option>
            <option value="daegu">대구</option>
            <option value="busan">부산</option>
            <option value="gwangju">광주</option>
            <option value="ulsan">울산</option>
            <option value="gangneung">강릉</option>
            <option value="jeju">제주</option>
            <option value="sejong">세종</option>
          </select>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
            title="기상청 실시간 날씨 새로고침"
          >
            <RotateCw size={13} className={loading ? "animate-spin text-primary" : ""} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-on-surface font-mono bg-surface-container-low border border-outline-variant p-2 rounded-lg">
        <div className="flex items-center gap-1.5">
          <Droplets size={12} className="text-primary" /> 습도 {weather?.humidity ?? 58}%
        </div>
        <div className="flex items-center gap-1.5">
          <Wind size={12} className="text-primary" /> 바람 {weather?.windSpeed ?? 1.5}m/s
        </div>
        <div className="flex items-center gap-1.5">
          <Umbrella size={12} className="text-primary" /> 강수량 {weather?.rain ?? 0}mm
        </div>
        <div className="text-on-surface-variant text-[11px] flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
          <span>기상청 공공데이터</span>
        </div>
      </div>

      {/* 시간대별 초단기 예보 */}
      <div className="flex justify-between text-center font-mono text-[11px] text-on-surface-variant border-t border-outline-variant pt-1.5 overflow-x-auto no-scrollbar">
        {weather?.hourly && weather.hourly.length > 0 ? (
          weather.hourly.slice(0, 6).map((h, idx) => (
            <div key={idx} className="flex-1 px-1">
              <div>{h.time}</div>
              <div className="font-bold text-on-surface mt-0.5">{h.temp}°</div>
              <div className="text-[10px] text-primary">{h.sky}</div>
            </div>
          ))
        ) : (
          <>
            <div>
              12시
              <br />
              15°
            </div>
            <div>
              15시
              <br />
              17°
            </div>
            <div>
              18시
              <br />
              14°
            </div>
            <div>
              21시
              <br />
              11°
            </div>
            <div>
              00시
              <br />
              9°
            </div>
            <div>
              03시
              <br />
              7°
            </div>
          </>
        )}
      </div>
    </div>
  );
}
