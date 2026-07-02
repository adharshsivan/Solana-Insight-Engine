import { useRef, useState, useEffect } from "react";

export type FlashDir = "up" | "down" | null;

export function useFlash(value: number): FlashDir {
  const prev = useRef(value);
  const [dir, setDir] = useState<FlashDir>(null);

  useEffect(() => {
    if (value !== prev.current) {
      setDir(value > prev.current ? "up" : "down");
      prev.current = value;
      const t = setTimeout(() => setDir(null), 700);
      return () => clearTimeout(t);
    }
  }, [value]);

  return dir;
}
