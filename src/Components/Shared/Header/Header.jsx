import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { HashLink } from "react-router-hash-link";
import { List, ArrowRight, Bag } from "react-bootstrap-icons";
import { useCart } from "../../../context/CartContext";

import Drawer from "../Drawer/Drawer";
import logo from "../../../assets/img/logo/nexa-studio-logo.png";

const menuList = [
  {
    id: 1,
    path: "/",
    name: "Home",
  },
  {
    id: 2,
    path: "/",
    section: "#about",
    name: "About",
  },
  {
    id: 3,
    path: "/",
    section: "#projects",
    name: "Work",
  },
  {
    id: 4,
    path: "/",
    section: "#services",
    name: "Services",
  },
  {
    id: 5,
    path: "/tools",
    name: "Tools",
  },
  {
    id: 6,
    path: "/",
    section: "#process",
    name: "Process",
  },
  {
    id: 7,
    path: "/portfolio",
    name: "Portfolio",
  },
  {
    id: 8,
    path: "/contact",
    name: "Contact",
  },
];

const Header = () => {
  const [isSidebarActive, setIsSidebarActive] = useState(false);
  const [menuActive, setMenuActive] = useState(false);
  const { cartCount, setIsCartOpen } = useCart();

  const headerRef = useRef(null);

  useEffect(() => {
    const header = headerRef.current;
    const parent = header.parentElement;

    // A fixed header leaves the page flow. Its height is kept free above the
    // content, so nothing jumps and menu links land where they should.
    const isSticky = () => {
      if (window.scrollY >= 35) {
        parent.style.paddingTop = `${header.offsetHeight}px`;
        header.classList.add("menu-fixed", "animated", "fadeInDown");
      } else {
        header.classList.remove("menu-fixed");
        parent.style.paddingTop = "";
      }
    };

    window.addEventListener("scroll", isSticky);
    window.addEventListener("resize", isSticky);
    return () => {
      window.removeEventListener("scroll", isSticky);
      window.removeEventListener("resize", isSticky);
      parent.style.paddingTop = "";
    };
  }, []);

  const handleHeaderToggle = () => {
    setMenuActive(!menuActive);
  };

  return (
    <header ref={headerRef} className="header-section">
      <div className="container">
        <div className="header-wrapper">
          <div className="main__logo">
            <Link to={"/"} className="logo">
              <img src={logo} alt="Sonu Goswami | Website Developer in Jodhpur - Nexa Studio" />
            </Link>
          </div>
          <ul className={`main-menu ${menuActive ? "active" : ""}`}>
            {menuList.map(({ id, name, path, section }) => {
              return (
                <li key={id}>
                  <HashLink
                    smooth
                    to={`${path}${section ? section : ""}`}
                    onClick={() => setMenuActive(false)}
                  >
                    {name}
                  </HashLink>
                </li>
              );
            })}
          </ul>
          <div className="menu__components d-flex align-items-center">
            {/* Ask AI Trigger */}
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new Event("nexa:open-ai"));
              }}
              className="nav__ai-btn d-none d-sm-flex align-items-center gap-2"
              title="Chat with 24/7 AI Guide"
              aria-label="Chat with 24/7 AI Guide"
            >
              <span className="ai-nav__dot"></span>
              <span className="ai-nav__text">Ask AI</span>
            </button>

            {/* Cart Trigger */}
            <button
              className={`nav__cart-btn ${cartCount === 0 ? "nav__cart-btn--empty" : ""}`}
              onClick={() => setIsCartOpen(true)}
              title="View Cart"
              aria-label="View Cart"
            >
              <Bag />
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </button>

            <Link
              to="/contact"
              className="d-flex fw-500 cmn--btn align-items-center gap-2"
            >
              <span className="get__text">Let&apos;s Talk</span>
              <span>
                <ArrowRight className="fz-20" />
              </span>
            </Link>
            <button
              type="button"
              onClick={handleHeaderToggle}
              className={`header-bar ${menuActive ? "active" : ""}`}
              aria-label={menuActive ? "Close menu" : "Open menu"}
              aria-expanded={menuActive}
            >
              <span></span>
              <span></span>
              <span></span>
            </button>
            <button
              type="button"
              onClick={() => setIsSidebarActive(true)}
              className="remove__click"
              aria-label="Open side panel"
              aria-expanded={isSidebarActive}
            >
              <List className="icon" />
            </button>
          </div>
        </div>
      </div>
      <Drawer
        isSidebarActive={isSidebarActive}
        setIsSidebarActive={setIsSidebarActive}
      />
    </header>
  );
};

export default Header;
