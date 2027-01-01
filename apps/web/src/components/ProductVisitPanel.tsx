import { useState } from "react";
import type { useProductVisitor } from "../features/visitor/useProductVisitor.ts";

export function ProductVisitPanel({ visitor }: { visitor: ReturnType<typeof useProductVisitor> }) {
  const [consent, setConsent] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { busy, session, message, pending, supported, proofLost } = visitor;
  const active = session?.status === "active";
  const canStart = !active && !visitor.hasPendingStart && !visitor.deleting;
  return (
    <div id="tabpanel-session" role="tabpanel" aria-labelledby="tab-btn-session"
      data-testid="product-visitor" style={{ display: "grid", gap: "12px" }}>
      <p role="status">
        {!supported ? "Trình duyệt này chưa hỗ trợ đồng bộ phiên an toàn."
          : visitor.deleting ? "Đang chờ xác nhận xóa phiên."
          : visitor.hasPendingStart ? "Đang chờ xác nhận bắt đầu phiên."
          : proofLost ? "Đã dừng ghi phiên."
          : session?.status === "ended" ? "Đã kết thúc phiên."
          : session?.status === "active" ? "Đang ghi phiên tham quan." : "Bạn đang tham quan tự do."}
        {pending > 0 && ` ${pending} thao tác đang chờ đồng bộ.`}
        {visitor.unrecorded > 0 && ` ${visitor.unrecorded} thao tác được giữ trên trình duyệt và chưa được ghi nhận.`}
      </p>
      {session && !proofLost && <p>Mã đối chiếu phiên Product · <code>{session.id.slice(0, 8)}</code></p>}
      {message && <p role="alert">{message}</p>}
      {canStart && supported && (
        <>
          <label className="checkbox-label">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            <span>Đồng ý lưu lượt ghé phòng và thao tác tương tác trong bản demo mô phỏng.</span>
          </label>
          <button type="button" className="btn btn-primary btn-sm" disabled={!consent || busy}
            onClick={() => {
              void visitor.start().then((started) => {
                if (started) setConsent(false);
              });
            }}>
            Bắt đầu ghi phiên
          </button>
        </>
      )}
      {active && supported && !visitor.deleting && (
        <button type="button" className="btn btn-secondary btn-sm" disabled={busy || proofLost || visitor.ending}
          onClick={() => { void visitor.record("session_end"); }}>
          Kết thúc phiên
        </button>
      )}
      {supported && (message || pending > 0 || visitor.hasPendingStart || visitor.deleting) && (
        <button type="button" className="btn btn-secondary btn-sm" disabled={busy}
          onClick={() => { void visitor.recover(); }}>Thử đồng bộ</button>
      )}
      {supported && visitor.canFinishWithUnrecorded && !proofLost && (
        <button type="button" className="btn btn-secondary btn-sm" disabled={busy}
          onClick={() => {
            if (window.confirm("Kết thúc phiên và giữ thao tác chưa đồng bộ trên trình duyệt?")) {
              void visitor.finishWithUnrecorded();
            }
          }}>Kết thúc và giữ thao tác chưa gửi trên máy</button>
      )}
      {supported && visitor.hasPendingStart && message && (
        <button type="button" className="btn btn-ghost btn-sm" disabled={busy}
          onClick={() => {
            if (window.confirm("Bỏ theo dõi lần bắt đầu trên máy này? Kết quả trên máy chủ chưa xác nhận.")) {
              void visitor.dismissStart().then((dismissed) => { if (dismissed) setConsent(false); });
            }
          }}>Bỏ theo dõi lần bắt đầu</button>
      )}
      {supported && visitor.unrecorded > 0 && (
        <button type="button" className="btn btn-ghost btn-sm" disabled={busy}
          onClick={() => {
            if (window.confirm("Xóa các thao tác chưa ghi đang lưu trên trình duyệt này?")) {
              void visitor.clearUnrecorded();
            }
          }}>Xóa thao tác chưa ghi trên máy</button>
      )}
      {supported && visitor.canClearLocal && (
        <button type="button" className="btn btn-ghost btn-sm" disabled={busy}
          onClick={() => {
            if (window.confirm("Xóa thông tin phiên đang lưu trên trình duyệt?")) {
              void visitor.clearLocal();
            }
          }}>Xóa thông tin trên trình duyệt</button>
      )}
      {session && supported && !visitor.deleting && !visitor.hasPendingStart && (
        <>
          {confirmDelete && <p>Xóa phiên và các thao tác đã ghi của phiên này khỏi máy chủ demo?</p>}
          <button type="button" className="btn btn-ghost btn-sm" disabled={busy || !visitor.canDelete}
            onClick={() => {
              if (confirmDelete) void visitor.forget();
              setConfirmDelete(!confirmDelete);
            }}>
            {confirmDelete ? "Xác nhận xóa phiên" : "Xóa dữ liệu phiên"}
          </button>
          {confirmDelete && <button type="button" className="btn btn-ghost btn-sm"
            onClick={() => setConfirmDelete(false)}>Hủy xóa</button>}
        </>
      )}
      {supported && visitor.removable.length > 0 && (
        <ul aria-label="Quyền xóa các phiên trước">
          {visitor.removable.map((entry) => (
            <li key={entry.id}>
              <button type="button" className="btn btn-ghost btn-sm" disabled={busy}
                onClick={() => {
                  if (window.confirm("Xóa phiên trước và các thao tác đã ghi trên máy chủ demo?")) {
                    void visitor.forgetPast(entry.id);
                  }
                }}>Xóa phiên trước {entry.id.slice(0, 8)}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
