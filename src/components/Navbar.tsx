import { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  clinicName: string;
  onBookClick: () => void;
}

export default function Navbar({ clinicName, onBookClick }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'About', href: '#about' },
    { label: 'Services', href: '#services' },
    { label: '3D Anatomy', href: '#anatomy' },
    { label: 'Dr. Goldie', href: '#dentist' },
    { label: 'Contact', href: '#contact' },
  ];

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/92 backdrop-blur-md border-b border-[#DCE7EF]">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className="font-display text-base sm:text-lg font-semibold tracking-tight text-[#123B60] whitespace-nowrap shrink-0 flex items-center gap-2.5"
        >
          <span className="w-2 h-2 rounded-full bg-[#1769AA] shrink-0" aria-hidden="true" />
          <span>{clinicName}</span>
        </a>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#687C8F]"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-[#1769AA] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#1769AA]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Primary CTA + Mobile Toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBookClick}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1769AA] rounded-xl hover:bg-[#123B60] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] shadow-xs"
          >
            Book Appointment
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#DCE7EF] bg-white text-[#152B40] hover:border-[#1769AA] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#DCE7EF] bg-white px-6 py-4 space-y-1">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={handleLinkClick}
              className="block py-2.5 text-sm font-medium text-[#152B40] hover:text-[#1769AA] min-h-[44px]"
            >
              {item.label}
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onBookClick();
            }}
            className="w-full mt-2 py-3 px-4 rounded-xl bg-[#1769AA] text-white text-sm font-semibold hover:bg-[#123B60] transition-colors min-h-[44px] cursor-pointer"
          >
            Book Appointment
          </button>
        </div>
      )}
    </header>
  );
}
