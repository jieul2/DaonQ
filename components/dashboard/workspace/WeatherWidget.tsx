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
} from "lucide-react";
import type { WeatherData } from "./types";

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

  const renderWeatherIcon = (status?: string, pty?: number, size = 30) => {
    if (pty === 1 || pty === 4 || status === "비" || status === "소나기") {
      return <CloudRain size={size} className="text-primary shrink-0" />;
    }
    if (pty === 2 || pty === 3 || status === "눈" || status === "비/눈") {
      return <CloudSnow size={size} className="text-primary shrink-0" />;
    }
    if (status === "흐림") return <Cloud size={size} className="text-on-surface-variant shrink-0" />;
    if (status === "구름많음") return <CloudSun size={size} className="text-primary shrink-0" />;
    return <Sun size={size} className="text-amber-500 shrink-0" />;
  };

  return (
    <div className="flex flex-col justify-between h-full gap-3 text-on-surface">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          {renderWeatherIcon(weather?.status, weather?.pty, 30)}
          <div className="min-w-0">
            <div className="text-2xl font-bold tabular-nums leading-none text-on-surface">
              {weather ? `${weather.temperature}°` : "--°"}
            </div>
            <div className="text-xs text-on-surface-variant mt-1 truncate">
              {weather?.location || (selectedCity === "daejeon" ? "대전" : "현재 위치")} · {weather?.status || "맑음"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <select
            value={selectedCity}
            onChange={handleCityChange}
            aria-label="도시 선택"
            className="text-[11px] font-medium bg-surface-container-low border border-outline-variant rounded-md px-1.5 py-1 text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer"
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
            <RotateCw size={13} className={loading ? "animate-spin text-primary" : ""} />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-4 text-xs text-on-surface-variant tabular-nums pt-2 border-t border-outline-variant/60">
        <span className="inline-flex items-center gap-1.5">
          <Droplets size={13} className="text-primary" />
          습도 <strong className="text-on-surface font-semibold">{weather?.humidity ?? 58}%</strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Wind size={13} className="text-primary" />
          바람 <strong className="text-on-surface font-semibold">{weather?.windSpeed ?? 1.5}m/s</strong>
        </span>
      </div>

      <div className="flex justify-between text-center tabular-nums text-[11px] text-on-surface-variant border-t border-outline-variant/60 pt-2 overflow-x-auto no-scrollbar">
        {weather?.hourly && weather.hourly.length > 0 ? (
          weather.hourly.slice(0, 6).map((h, idx) => (
            <div key={idx} className="flex-1 px-0.5 space-y-0.5">
              <div>{h.time}</div>
              <div className="font-semibold text-on-surface">{h.temp}°</div>
            </div>
          ))
        ) : (
          <div className="w-full text-center py-1 text-on-surface-variant">
            예보 정보를 불러오는 중
          </div>
        )}
      </div>
    </div>
  );
}
