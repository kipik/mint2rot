import React, { useEffect, useRef, useState } from 'react';

interface ScreenTransitionProps {
  screenKey: string;
  children: React.ReactNode;
}

export const ScreenTransition: React.FC<ScreenTransitionProps> = ({
  screenKey,
  children,
}) => {
  const prevKeyRef = useRef<string>(screenKey);
  const [veilKey, setVeilKey] = useState<number>(0);

  useEffect(() => {
    if (prevKeyRef.current !== screenKey) {
      prevKeyRef.current = screenKey;
      setVeilKey((k) => k + 1);
    }
  }, [screenKey]);

  return (
    <>
      <div
        key={screenKey}
        className="relative z-[2] min-h-screen animate-screen-reveal"
      >
        {children}
      </div>
      {veilKey > 0 && (
        <div
          key={`veil-${veilKey}`}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 animate-veil-sweep"
        />
      )}
    </>
  );
};
