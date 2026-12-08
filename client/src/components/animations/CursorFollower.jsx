
import { useEffect, useRef } from 'react';

export default function CursorFollower() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;

    if (!finePointer) return;

    const handlePointerMove = (event) => {
      const { clientX, clientY } = event;

      if (dotRef.current) {
        dotRef.current.style.transform =
          `translate3d(${clientX}px, ${clientY}px, 0)`;
      }

      if (ringRef.current) {
        ringRef.current.style.transform =
          `translate3d(${clientX}px, ${clientY}px, 0)`;
      }
    };

    window.addEventListener('pointermove', handlePointerMove);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, []);

  return (
    <>
      <div ref={ringRef} className="metro-cursor-ring" />
      <div ref={dotRef} className="metro-cursor-dot" />
    </>
  );
}
