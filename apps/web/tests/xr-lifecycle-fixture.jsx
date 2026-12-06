import React, { useCallback, useLayoutEffect, useMemo } from "react";
import { createRoot } from "react-dom/client";
import { useP507Session } from "../src/runtime/p507/session.ts";

const root = createRoot(document.getElementById("root"));
const fixture = window.lifecycle = {
  calls: [], grants: [], closes: [], holdClose: false, storeOwns: true, hidden: false,
};
Object.defineProperty(document, "hidden", { get: () => fixture.hidden });
const system = new EventTarget();
system.isSessionSupported = async () => true;
system.requestSession = mode => {
  fixture.calls.push({ mode, activated: navigator.userActivation.isActive });
  return new Promise((resolve, reject) => fixture.grants.push({ resolve, reject }));
};
Object.defineProperty(navigator, "xr", { value: system });
fixture.grant = index => {
  const session = new EventTarget();
  let closed = false;
  const end = () => {
    if (closed) return;
    closed = true;
    session.dispatchEvent(new Event("end"));
  };
  session.end = () => {
    if (closed) return Promise.reject(new DOMException("Already ended", "InvalidStateError"));
    fixture.closes.push(index);
    if (!fixture.holdClose) {
      end();
      return Promise.resolve();
    }
    return new Promise(resolve => { fixture.completeClose = () => { end(); resolve(); }; });
  };
  fixture.runtimeEnd = end;
  fixture.grants[index].resolve(session);
};

function Harness() {
  const clear = useCallback(() => {}, []);
  const xr = useP507Session(clear);
  const attach = xr.attachRenderer;
  const makeRenderer = useCallback(() => ({
    xr: {
      setReferenceSpaceType() {},
      async setSession(session) {
        if (!fixture.storeOwns) return;
        xr.store.setState({ session });
        session.addEventListener("end", () => xr.store.setState({ session: undefined }), { once: true });
      },
    },
  }), [xr.store]);
  const renderer = useMemo(makeRenderer, [makeRenderer]);
  useLayoutEffect(() => {
    attach(renderer);
    return () => attach(undefined);
  }, [renderer, attach]);
  fixture.replaceRenderer = () => attach(makeRenderer());
  fixture.lose = xr.lostContext;
  fixture.restore = xr.restoredContext;

  return <main>
    <button id="ar" onClick={() => void xr.enter("immersive-ar")}>AR</button>
    <button id="vr" onClick={() => void xr.enter("immersive-vr")}>VR</button>
    <button id="exit" onClick={xr.exit}>Exit</button>
    <output id="phase" data-ready={Boolean(xr.store) && xr.support.every(x => x === "supported")}
      data-active={xr.active}>{xr.status}</output>
  </main>;
}

fixture.unmount = () => root.render(null);
fixture.mount = () => root.render(<Harness />);
fixture.mount();
