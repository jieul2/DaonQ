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
  CloudDrizzle,
  MapPin,
} from "lucide-react";
import type { WeatherData } from "./types";

function renderWeatherIcon(status?: string, pty?: number, size = 34) {
  if (pty === 1 || pty === 4 || status === "비" || status === "소나기") {
    return <CloudRain size={size} className="text-primary shrink-0" strokeWidth={1.75} />;
  }
  if (pty === 2 || pty === 3 || status === "눈" || status === "비/눈") {
    return <CloudSnow size={size} className="text-primary shrink-0" strokeWidth={1.75} />;
  }
  if (status === "흐림") {
    return <Cloud size={size} className="text-on-surface-variant shrink-0" strokeWidth={1.75} />;
  }
  if (status === "구름많음") {
    return <CloudSun size={size} className="text-primary shrink-0" strokeWidth={1.75} />;
  }
  return <Sun size={size} className="text-amber-500 shrink-0" strokeWidth={1.75} />;
}

export function WeatherWidget() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCity, setSelectedCity] = useState("current");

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
        () => {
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
          } catch {}
          await loadFallbackCity();
        },
        () => {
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
    if (newCity === "current") fetchCurrentLocationWeather();
    else fetchCityWeather(newCity);
  };

  const handleRefresh = () => {
    if (selectedCity === "current") fetchCurrentLocationWeather();
    else fetchCityWeather(selectedCity);
  };

  const hourly = weather?.hourly?.slice(0, 6) ?? [];

  return (
    <div className="flex flex-col justify-between h-full gap-2.5 text-on-surface">
      {/* 상단 위치 & 컨트롤 */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0 text-xs text-on-surface-variant">
          <MapPin size={12} className="text-primary shrink-0" />
          <span className="truncate font-medium text-on-surface">
            {weather?.location || (selectedCity === "daejeon" ? "대전" : "현재 위치")}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <select
            value={selectedCity}
            onChange={handleCityChange}
            aria-label="도시 선택"
            className="text-[11px] font-medium bg-surface-container-lowest border border-outline-variant rounded-md px-1.5 py-0.5 text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer"
          >
            <option value="current">현재 위치</option>
            <option value="daejeon">대전</option>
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
            className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
            title="날씨 새로고침"
            aria-label="날씨 새로고침"
          >
            <RotateCw size={12} className={loading ? "animate-spin text-primary" : ""} />
          </button>
        </div>
      </div>

      {/* 중앙 현재 기온 & 상태 */}
      <div className="flex items-center justify-between gap-3 py-1">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="text-[40px] font-semibold tracking-tight leading-none tabular-nums text-on-surface">
              {weather ? `${weather.temperature}°` : "--°"}
            </span>
            <span className="text-sm font-medium text-on-surface-variant truncate">
              {weather?.status || (loading ? "불러오는 중" : "맑음")}
            </span>
          </div>
        </div>
        <div className="shrink-0">
          {renderWeatherIcon(weather?.status, weather?.pty, 38)}
        </div>
      </div>

      {/* 습도 · 바람 · 강수 지표 */}
      <div className="grid grid-cols-3 divide-x divide-outline-variant/60 border-y border-outline-variant/60 py-2 text-center tabular-nums">
        <div className="px-1">
          <div className="inline-flex items-center gap-1 text-[11px] text-on-surface-variant">
            <Droplets size={11} className="text-primary" />
            <span>습도</span>
          </div>
          <div className="text-xs font-semibold text-on-surface mt-0.5">
            {weather?.humidity ?? "-"}%
          </div>
        </div>
        <div className="px-1">
          <div className="inline-flex items-center gap-1 text-[11px] text-on-surface-variant">
            <Wind size={11} className="text-primary" />
            <span>바람</span>
          </div>
          <div className="text-xs font-semibold text-on-surface mt-0.5">
            {weather?.windSpeed ?? "-"}m/s
          </div>
        </div>
        <div className="px-1">
          <div className="inline-flex items-center gap-1 text-[11px] text-on-surface-variant">
            <CloudDrizzle size={11} className="text-primary" />
            <span>강수</span>
          </div>
          <div className="text-xs font-semibold text-on-surface mt-0.5">
            {weather ? `${weather.rain ?? 0}mm` : "-"}
          </div>
        </div>
      </div>

      {/* 시간대별 예보 */}
      <div className="grid grid-cols-6 gap-1 text-center tabular-nums pt-0.5">
        {hourly.length > 0 ? (
          hourly.map((h, idx) => (
            <div key={`${h.time}-${idx}`} className="flex flex-col items-center gap-1">
              <span className="text-[11px] text-on-surface-variant leading-none">{h.time}</span>
              {renderWeatherIcon(h.sky, h.pty, 15)}
              <span className="text-xs font-semibold text-on-surface leading-none">{h.temp}°</span>
            </div>
          ))
        ) : (
          <div className="col-span-6 text-center py-2 text-[11px] text-on-surface-variant">
            예보 정보를 불러오는 중...
          </div>
        )}
      </div>
    </div>
  );
}
