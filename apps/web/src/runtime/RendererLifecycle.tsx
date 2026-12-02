import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { WebGLRenderer } from "three";

export function RendererLifecycle({
  attach,
  contextLost,
  contextRestored,
  onFirstRender,
}: {
  attach(renderer: WebGLRenderer | undefined): void;
  contextLost(): void;
  contextRestored(): void;
  onFirstRender?: (calls: number) => void;
}) {
  const gl = useThree((state) => state.gl);
  const callbacks = useRef({ contextLost, contextRestored, onFirstRender });
  callbacks.current = { contextLost, contextRestored, onFirstRender };
  const reported = useRef(false);

  useEffect(() => {
    const element = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      callbacks.current.contextLost();
    };
    const restored = () => callbacks.current.contextRestored();
    element.addEventListener("webglcontextlost", lost);
    element.addEventListener("webglcontextrestored", restored);
    attach(gl);
    return () => {
      element.removeEventListener("webglcontextlost", lost);
      element.removeEventListener("webglcontextrestored", restored);
      attach(undefined);
    };
  }, [gl, attach]);

  useFrame(() => {
    if (!reported.current && gl.info.render.calls > 0) {
      reported.current = true;
      callbacks.current.onFirstRender?.(gl.info.render.calls);
    }
  });

  return null;
}

export function isWebGL2Supported(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2"));
  } catch {
    return false;
  }
}
