import { useState, useEffect, useRef, useCallback } from "react";

const useCountdown = (initialSeconds) => {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef(null);
  const totalRef = useRef(initialSeconds);

  useEffect(() => {
    if (!isRunning) return undefined;

    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(intervalRef.current);
  }, [isRunning]);

  const start = useCallback((seconds = initialSeconds) => {
    clearInterval(intervalRef.current);
    totalRef.current = seconds;
    setSecondsLeft(seconds);
    setIsRunning(true);
  }, [initialSeconds]);

  const stop = useCallback(() => {
    clearInterval(intervalRef.current);
    setIsRunning(false);
  }, []);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const formatted = `${minutes}:${seconds.toString().padStart(2, "0")}`;
  const percent = totalRef.current
    ? Math.max(0, Math.min(100, (secondsLeft / totalRef.current) * 100))
    : 0;
  const isExpired = secondsLeft === 0;
  const isDanger = secondsLeft > 0 && secondsLeft < 30;

  return { secondsLeft, isRunning, isExpired, isDanger, formatted, percent, start, stop };
};

export default useCountdown;
