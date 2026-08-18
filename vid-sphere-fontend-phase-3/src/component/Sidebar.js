// Sidebar.js
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import "./css/Sidebar.css";
import {
  IconMenu,
  IconClose,
  IconHome,
  IconHeart,
  IconHistory,
  IconFolder,
  IconComment,
  IconUsers,
  IconSettings,
  IconUpload,
  IconPlaylist,
} from "./Icon";

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const toggleSidebar = () => setIsOpen(!isOpen);

  const navItems = [
    { to: "/", icon: IconHome, label: "Home" },
    { to: "/upload", icon: IconUpload, label: "Upload Video" },
    { to: "/playlists", icon: IconPlaylist, label: "Playlists" },
    { to: "/like-videos", icon: IconHeart, label: "Liked Videos" },
    { to: "/my-watchhistory", icon: IconHistory, label: "History" },
    { to: "/my-channel", icon: IconFolder, label: "My Content" },
    { to: "/commente-videos", icon: IconComment, label: "Comments" },
    { to: "/subscribed", icon: IconUsers, label: "Subscribed" },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <>
      {/* Hamburger Button - Visible only on mobile */}
      <button className="mobile-menu-btn" onClick={toggleSidebar} aria-label="Toggle menu">
        {isOpen ? <IconClose size={20} /> : <IconMenu size={20} />}
      </button>

      {/* Sidebar */}
      <aside className={`sidebar-container ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-inner">
          <ul className="sidebar-nav">
            {navItems.map((item) => {
              const ItemIcon = item.icon;
              return (
                <li key={item.to} className="sidebar-item">
                  <Link
                    to={item.to}
                    className={`sidebar-link ${isActive(item.to) ? 'active' : ''}`}
                    onClick={() => setIsOpen(false)} // Close on mobile after click
                  >
                    <span className="icon"><ItemIcon size={19} /></span>
                    <span className="label">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="sidebar-bottom">
            <Link to="/settings" className="sidebar-bottom-btn">
              <IconSettings size={18} />
              <span>Settings</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* Overlay when sidebar is open on mobile */}
      {isOpen && <div className="sidebar-overlay" onClick={toggleSidebar}></div>}
    </>
  );
};

export default Sidebar;
