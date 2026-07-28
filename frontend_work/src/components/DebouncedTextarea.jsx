import React, { useState, useEffect } from 'react';

/**
 * An optimized textarea component that debounces updates to the parent state.
 * This prevents massive components from re-rendering on every single keystroke.
 */
export default function DebouncedTextarea({ value, onChange, debounceMs = 300, ...props }) {
  const [localValue, setLocalValue] = useState(value || '');

  // Keep local state in sync if parent value changes externally
  useEffect(() => {
    setLocalValue(value || '');
  }, [value]);

  // Debounce the changes back to the parent
  useEffect(() => {
    const handler = setTimeout(() => {
      if (localValue !== (value || '')) {
        onChange(localValue);
      }
    }, debounceMs);

    return () => clearTimeout(handler);
  }, [localValue, value, onChange, debounceMs]);

  // Flush immediately on blur (e.g. before submit button click)
  const handleBlur = (e) => {
    if (localValue !== (value || '')) {
      onChange(localValue);
    }
    if (props.onBlur) {
      props.onBlur(e);
    }
  };

  // Flush immediately on Enter key to prevent stale state on submission
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      if (localValue !== (value || '')) {
        onChange(localValue);
      }
    }
    if (props.onKeyDown) {
      props.onKeyDown(e);
    }
  };

  return (
    <textarea
      {...props}
      value={localValue}
      onChange={(e) => setLocalValue(e.target.value)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    />
  );
}
