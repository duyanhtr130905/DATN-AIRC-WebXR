import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Box, Building2, Compass, Home, Menu, ShieldCheck, X } from "lucide-react";
import { useFocusTrap } from "../hooks/useFocusTrap.ts";

interface AppShellProps {
  pathname: string;
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
  children: ReactNode;
  hideFooter?: boolean;
  devOnlyNotice?: boolean;
}

const guest = import.meta.env.MODE === "guest-preview";
const NAV_ITEMS = [
  { href: "/", label: "Tổng quan", icon: Home },
  { href: "/spaces", label: "Không gian", icon: Building2 },
  { href: "/visit/p507", label: "Tham quan P507", icon: Compass },
  ...(guest ? [] : [{ href: "/admin", label: "Quản trị", icon: ShieldCheck }]),
];

export function AppShell({ pathname, onNavigate, children, hideFooter = false }: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);

  useFocusTrap(menuOpen, drawerRef, () => setMenuOpen(false));

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const isCurrent = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <>
      <a className="skip-link" href="#main-content">
        Chuyển đến nội dung chính
      </a>
      <header className="site-header">
        <div className="container site-header-inner">
          <a
            href="/"
            className="brand-link"
            onClick={(e) => onNavigate(e, "/")}
            aria-label="AIRC Digital Twin — Về trang chủ"
          >
            <span className="brand-mark" aria-hidden="true">
              <Box size={18} strokeWidth={2.1} />
            </span>
            <span className="brand-text">
              <span className="brand-title">AIRC Digital Twin</span>
              <span className="brand-sub">Không gian mô phỏng WebXR</span>
            </span>
          </a>

          <nav className="nav-links" aria-label="Điều hướng chính">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className="nav-link"
                  aria-current={isCurrent(item.href) ? "page" : undefined}
                  onClick={(e) => onNavigate(e, item.href)}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="header-right">
            <span className="badge badge-info header-env-badge">
              {guest ? "Tham quan đọc thông tin mô phỏng" : "Provisional · Synthetic DEV"}
            </span>
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Mở menu điều hướng"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          className="mobile-drawer-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMenuOpen(false);
          }}
        >
          <div
            id="mobile-nav-drawer"
            ref={drawerRef}
            className="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu điều hướng"
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <strong>Điều hướng</strong>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                aria-label="Đóng menu"
                onClick={() => setMenuOpen(false)}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <nav style={{ display: "flex", flexDirection: "column", gap: "6px" }} aria-label="Menu di động">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    className="nav-link"
                    aria-current={isCurrent(item.href) ? "page" : undefined}
                    onClick={(e) => {
                      setMenuOpen(false);
                      onNavigate(e, item.href);
                    }}
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </nav>
            <div style={{ marginTop: "auto", paddingTop: "16px", borderTop: "1px solid var(--border-hairline)" }}>
              <span className="badge badge-info">{guest ? "Tham quan đọc thông tin mô phỏng" : "Provisional · Synthetic DEV"}</span>
            </div>
          </div>
        </div>
      )}

      <div id="main-content" tabIndex={-1}>
        {children}
      </div>

      {!hideFooter && (
        <footer className="site-footer">
          <div className="container site-footer-grid">
            <div>
              <strong style={{ color: "var(--ink-primary)" }}>
                {guest ? "AIRC WebXR Digital Twin · Tham quan P507" : "AIRC WebXR Digital Twin — Phiên bản tích hợp giao diện (DEV / Loopback)"}
              </strong>
              <p style={{ marginTop: "4px", maxWidth: "66ch" }}>
                Phòng P507 sử dụng baseline R5 Compact (7,26 × 10,76 × 3,50 m) với dữ liệu
                synthetic / provisional chờ xác nhận khảo sát thực địa và quyền dữ liệu từ AIRC.
                Chưa công bố sản phẩm hoặc bật thu thập khách thật.
              </p>
            </div>
            <div style={{ textAlign: "left" }}>
              <div>Ký hiệu hình học chỉ là biểu trưng giao diện, không phải logo chính thức của AIRC.</div>
              {!guest && <div style={{ marginTop: "4px" }}>
                <a href="/?mode=offline" style={{ textDecoration: "underline" }}>
                  DEMO offline &amp; phiên M4 mẫu
                </a>
                {" · "}
                <a href="/?mode=live" style={{ textDecoration: "underline" }}>
                  M1-C Vertical Slice
                </a>
              </div>}
            </div>
          </div>
        </footer>
      )}
    </>
  );
}
