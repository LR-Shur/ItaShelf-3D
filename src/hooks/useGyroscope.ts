import { useCallback, useEffect, useState } from 'react'

interface GyroTilt {
  x: number
  y: number
}

interface UseGyroscopeResult {
  enabled: boolean
  supported: boolean
  toggleGyro: () => Promise<boolean>
}

interface DeviceOrientationEventiOS extends DeviceOrientationEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

export function useGyroscope(onTilt: (tilt: GyroTilt, active: boolean) => void): UseGyroscopeResult {
  const [enabled, setEnabled] = useState(false)
  const supported = typeof window !== 'undefined' && 'DeviceOrientationEvent' in window

  useEffect(() => {
    if (!enabled || !supported) {
      onTilt({ x: 0, y: 0 }, false)
      return
    }

    const handleOrientation = (e: DeviceOrientationEvent) => {
      const gamma = e.gamma ?? 0 // Left-right tilt [-90, 90]
      const beta = e.beta ?? 45 // Front-back tilt [-180, 180], ~45 deg neutral hold
      const x = Math.max(-1, Math.min(1, gamma / 35))
      const y = Math.max(-1, Math.min(1, (beta - 45) / 35))
      onTilt({ x, y }, true)
    }

    window.addEventListener('deviceorientation', handleOrientation, true)
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation, true)
      onTilt({ x: 0, y: 0 }, false)
    }
  }, [enabled, supported, onTilt])

  const toggleGyro = useCallback(async (): Promise<boolean> => {
    if (!supported) return false
    if (enabled) {
      setEnabled(false)
      return true
    }

    const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationEventiOS
    if (typeof ctor.requestPermission === 'function') {
      try {
        const res = await ctor.requestPermission()
        if (res === 'granted') {
          setEnabled(true)
          return true
        }
        return false
      } catch {
        return false
      }
    }

    setEnabled(true)
    return true
  }, [enabled, supported])

  return { enabled, supported, toggleGyro }
}
