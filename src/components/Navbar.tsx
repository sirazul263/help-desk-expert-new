"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Mail,
  Menu,
  MessageSquare,
  PhoneCall,
  ShieldCheck,
  ShoppingBag,
  Undo2,
  X,
} from "lucide-react";
import BrandIcon from "@/components/BrandIcon";

const services = [
  {
    href: "/shopify-customer-support",
    label: "Shopify Customer Support",
    desc: "Support for your Shopify store",
    icon: ShoppingBag,
  },
  {
    href: "/services#live-chat",
    label: "Live Chat",
    desc: "Answers while shoppers browse",
    icon: MessageSquare,
  },
  {
    href: "/services#email",
    label: "Email & Tickets",
    desc: "Orders, shipping and sizing",
    icon: Mail,
  },
  {
    href: "/services#calls",
    label: "Phone Calls",
    desc: "Help for customers who call",
    icon: PhoneCall,
  },
  {
    href: "/returns-refunds-support",
    label: "Returns & Refunds",
    desc: "Followed up until settled",
    icon: Undo2,
  },
  {
    href: "/payment-dispute-help",
    label: "Disputes & Chargebacks",
    desc: "PayPal, Klarna, Airwallex",
    icon: ShieldCheck,
  },
  {
    href: "/services#weekends",
    label: "Weekend & Holiday Cover",
    desc: "Replies when your team is off",
    icon: Clock,
  },
];

const navItems = [
  { href: "/how-it-works", label: "How It Works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About Us" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

const servicePages = [
  "/services",
  "/shopify-customer-support",
  "/payment-dispute-help",
  "/returns-refunds-support",
];

type NavUser = {
  name?: string;
  image?: string;
  role: string;
};

export default function Navbar({ user }: { user?: NavUser | null }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);

  const dashboardHref = user?.role === "ADMIN" ? "/admin" : "/dashboard";
  const initials = user?.name
    ? user.name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "";
  const onServices = servicePages.includes(pathname);

  const closeAll = () => {
    setMobileOpen(false);
    setServicesOpen(false);
  };

  return (
    <nav
      className="site-nav"
      aria-label="Main"
      onKeyDown={(e) => {
        if (e.key === "Escape") closeAll();
      }}
    >
      <Link href="/" className="logo" onClick={closeAll}>
        <BrandIcon />
        HelpDesk<span className="text-brand">Xpert</span>
      </Link>

      <ul className="nav-links">
        <li
          className="nav-has-menu"
          onMouseEnter={() => setServicesOpen(true)}
          onMouseLeave={() => setServicesOpen(false)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setServicesOpen(false);
            }
          }}
        >
          <Link
            href="/services"
            onClick={closeAll}
            className={`nav-link nav-link-services ${onServices ? "active" : ""}`}
            aria-current={pathname === "/services" ? "page" : undefined}
          >
            Services
          </Link>
          <button
            type="button"
            className="nav-chevron"
            aria-label="Show all services"
            aria-expanded={servicesOpen}
            aria-controls="nav-services"
            onClick={() => setServicesOpen(true)}
          >
            <ChevronDown aria-hidden="true" />
          </button>
          {servicesOpen && (
            <div className="nav-menu" id="nav-services">
              <div className="nav-menu-card">
                <ul>
                  {services.map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} onClick={closeAll}>
                        <span className="nav-menu-icon">
                          <item.icon aria-hidden="true" />
                        </span>
                        <span>
                          <strong>{item.label}</strong>
                          <small>{item.desc}</small>
                        </span>
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link
                      href="/services"
                      onClick={closeAll}
                      className="nav-menu-all"
                    >
                      See all services
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          )}
        </li>
        {navItems.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className={`nav-link ${pathname === item.href ? "active" : ""}`}
              aria-current={pathname === item.href ? "page" : undefined}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>

      <div className="nav-ctas">
        {user ? (
          <Link
            href={dashboardHref}
            aria-label={`${user.name ?? "Your"} account`}
            className="nav-user"
          >
            {user.image ? (
              <Image
                src={user.image}
                alt=""
                width={32}
                height={32}
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <span className="w-8 h-8 rounded-full bg-brand text-white text-xs font-bold flex items-center justify-center shrink-0">
                {initials}
              </span>
            )}
            <span className="nav-user-name">{user.name}</span>
          </Link>
        ) : (
          <>
            <Link href="/login" className="nav-login">
              Log In
            </Link>
            <Link href="/contact" className="nav-cta">
              Get Started
            </Link>
          </>
        )}
        <button
          type="button"
          className="nav-toggle"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
            className="nav-mobile"
          >
            <ul>
              <li>
                <button
                  type="button"
                  className={`nav-mobile-link ${onServices ? "active" : ""}`}
                  aria-expanded={servicesOpen}
                  onClick={() => setServicesOpen(!servicesOpen)}
                >
                  Services
                  <ChevronDown
                    aria-hidden="true"
                    className={servicesOpen ? "rotate-180" : ""}
                  />
                </button>
                {servicesOpen && (
                  <ul className="nav-mobile-services">
                    {services.map((item) => (
                      <li key={item.href}>
                        <Link href={item.href} onClick={closeAll}>
                          <item.icon aria-hidden="true" />
                          {item.label}
                        </Link>
                      </li>
                    ))}
                    <li>
                      <Link href="/services" onClick={closeAll}>
                        <ArrowRight aria-hidden="true" />
                        See all services
                      </Link>
                    </li>
                  </ul>
                )}
              </li>
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={closeAll}
                    className={`nav-mobile-link ${pathname === item.href ? "active" : ""}`}
                    aria-current={pathname === item.href ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="nav-mobile-ctas">
              <Link href="/contact" onClick={closeAll} className="nav-cta">
                Book a Free Consultation
              </Link>
              {!user && (
                <Link href="/login" onClick={closeAll} className="nav-login">
                  Log In
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
