import { useEffect, useState } from 'react'

/*
  Returns `value`, but only after it has stopped changing for `delayMs`.
  Used for the search box: we wait until the user pauses typing
  instead of sending one request per key press.
*/
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    // If value changes before the timer fires, cancel the old timer.
    return () => clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}
