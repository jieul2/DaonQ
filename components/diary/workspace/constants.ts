import { Cloud, CloudRain, Snowflake, Sun, Wind } from "lucide-react";
import type { WeatherOption } from "./types";

export const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "";
export const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || "";

export const WEATHER_OPTIONS: WeatherOption[] = [
  { id: "sunny", label: "맑음", icon: Sun },
  { id: "cloudy", label: "흐림", icon: Cloud },
  { id: "rainy", label: "비", icon: CloudRain },
  { id: "snowy", label: "눈", icon: Snowflake },
  { id: "windy", label: "바람", icon: Wind },
];

export const DEFAULT_NOTE_FOLDERS = ["전체", "일반", "오늘의 일기", "생각 & 메모", "아이디어"] as const;
