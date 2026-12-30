const movingPhases = new Set(["Đang phát", "Đang lắng nghe", "Đang tra cứu"]);

export function canAnimate(phase: string, distanceSquared: number, reduced: boolean, hidden: boolean) {
  return !hidden && !reduced && distanceSquared <= 49 && movingPhases.has(phase);
}

export function headPose(seated: boolean, phase: string, x: number, z: number, now: number, wordAt: number | null) {
  // Keep a stable gaze when the visitor crosses behind the character.
  const yaw = Math.atan2(x, Math.max(.28, z));
  const pitch = phase === "Đang lắng nghe" ? -.06 : phase === "Đang tra cứu" ? .12 : 0;
  const age = wordAt === null ? Infinity : Math.max(0, now - wordAt);
  const pulse = age < 320 ? 1.65 * Math.exp(-age / 115) : .6 + .42 * Math.sin(now * .018);
  return {
    yaw: Math.max(-1.02, Math.min(1.02, yaw)),
    pitch: pitch + .022 * Math.sin(now * .003 + (seated ? 1 : 0)),
    mouth: phase === "Đang phát" ? 1 + pulse : 1,
  };
}
