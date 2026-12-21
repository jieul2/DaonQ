import { useEffect, Dispatch, SetStateAction, MutableRefObject } from "react";
import { toast } from "@/lib/toast";
import { DrawTool, Point } from "../types";
import { KEYBOARD_MIN_ZOOM, MAX_ZOOM, MIN_ZOOM } from "./canvasRenderer";

interface UseDrawingShortcutsOptions {
  queryId: string | null;
  prevToolRef: MutableRefObject<DrawTool>;
  setTool: Dispatch<SetStateAction<DrawTool>>;
  setZoomLevel: Dispatch<SetStateAction<number>>;
  setPanOffset: Dispatch<SetStateAction<Point>>;
  handleUndo: () => void;
  handleRedo: () => void;
}

export function useDrawingShortcuts({
  queryId,
  prevToolRef,
  setTool,
  setZoomLevel,
  setPanOffset,
  handleUndo,
  handleRedo,
}: UseDrawingShortcutsOptions) {
  // Ctrl/Cmd + 마우스 휠 축소/확대 지원 (브라우저 기본 줌 방지)
  useEffect(() => {
    if (!queryId) return;

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        const delta = e.deltaY < 0 ? 0.08 : -0.08;
        setZoomLevel((z) =>
          Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((z + delta).toFixed(2))))
        );
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false, capture: true });
    return () => {
      window.removeEventListener("wheel", onWheel, { capture: true });
    };
  }, [queryId, setZoomLevel]);

  // 키보드 단축키 (스페이스바 패닝, 줌, 실행취소/다시실행, 도구 전환)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        setTool((cur) => {
          if (cur !== "hand") {
            prevToolRef.current = cur;
          }
          return "hand";
        });
        return;
      }

      if (e.ctrlKey || e.metaKey) {
        if (e.key === "=" || e.key === "+") {
          e.preventDefault();
          setZoomLevel((z) => Math.min(MAX_ZOOM, Number((z + 0.1).toFixed(2))));
          return;
        }
        if (e.key === "-" || e.key === "_") {
          e.preventDefault();
          setZoomLevel((z) => Math.max(KEYBOARD_MIN_ZOOM, Number((z - 0.1).toFixed(2))));
          return;
        }
        if (e.key === "0") {
          e.preventDefault();
          setZoomLevel(1);
          setPanOffset({ x: 0, y: 0 });
          return;
        }
      }

      const key = e.key.toLowerCase();

      if ((e.ctrlKey || e.metaKey) && key === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && key === "y") {
        e.preventDefault();
        handleRedo();
      } else if (key === "v") {
        setTool("pen");
        toast.info("선택/펜 도구로 전환되었습니다 (V)");
      } else if (key === "h") {
        setTool((cur) => {
          const next = cur === "hand" ? prevToolRef.current || "pen" : "hand";
          toast.info(
            next === "hand" ? "잡기 도구로 전환되었습니다 (H)" : "선택 도구로 전환되었습니다 (V)"
          );
          return next;
        });
      } else if (key === "p") {
        setTool("pen");
      } else if (key === "b") {
        setTool("highlighter");
      } else if (key === "e") {
        setTool("eraser");
      } else if (key === "l") {
        setTool("line");
      } else if (key === "r") {
        setTool("rect");
      } else if (key === "c") {
        setTool("circle");
      } else if (key === "t") {
        setTool("text");
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        setTool(prevToolRef.current || "pen");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [prevToolRef, setTool, setZoomLevel, setPanOffset, handleUndo, handleRedo]);
}
