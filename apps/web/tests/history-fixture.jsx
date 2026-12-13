import React from "react";
import { createRoot } from "react-dom/client";
import { AdminInspectorPanel } from "../src/components/AdminInspectorPanel.tsx";

const root = createRoot(document.getElementById("root"));
window.pending = [];
// Deliberately ignore abort in the transport. The consumer must reject stale completions.
const fetchStateHistory = (id, after, signal) => new Promise((resolve, reject) => {
  window.pending.push({ id, after, signal, resolve, reject });
});
window.show = (id, version) => {
  const roomSchedule = { id, version, value: { status: "available", activity: id } };
  root.render(<AdminInspectorPanel roomName="Fixture" projection={{ roomSchedule }}
    adminViewer={{ sync: "CONNECTED", snapshotStatus: "ready", hasSyncedOnce: true }}
    nowMs={Date.now()} fetchStateHistory={fetchStateHistory} />);
};
window.dispose = () => root.unmount();
