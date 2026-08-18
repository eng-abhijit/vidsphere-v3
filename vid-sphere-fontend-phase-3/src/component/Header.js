import React, { useState, useEffect, useRef } from "react";
import Cookies from "js-cookie";
import "./css/Header.css";
import { useNavigate, Link } from "react-router-dom";
import { IconSearch, IconLogOut, IconPlay, IconHistory, IconClose } from "./Icon";

const SUGGEST_LIMIT_DEBOUNCE_MS = 250;

const Header = () => {
  const [query, setQuery] = useState("");
  const [suggestOwn, setSuggestOwn] = useState([]);
  const [suggestOthers, setSuggestOthers] = useState([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const navigate = useNavigate();
  const wrapperRef = useRef(null);
  const debounceRef = useRef(null);
  const abortRef = useRef(null);

  const combinedList = [
    ...suggestOwn.map((s) => ({ ...s, own: true })),
    ...suggestOthers.map((s) => ({ ...s, own: false })),
  ];

  // debounced suggestion fetch as the user types
  useEffect(() => {
    const trimmed = query.trim();
    clearTimeout(debounceRef.current);

    if (!trimmed) {
      setSuggestOwn([]);
      setSuggestOthers([]);
      setShowSuggest(false);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch(
          `/api/v1/search/suggestions?q=${encodeURIComponent(trimmed)}`,
          { credentials: "include", signal: controller.signal }
        );
        const data = await res.json();
        if (data.success) {
          setSuggestOwn(data.data.own || []);
          setSuggestOthers(data.data.suggestions || []);
          setShowSuggest(true);
          setActiveIndex(-1);
        }
      } catch (err) {
        if (err.name !== "AbortError") console.error("Suggestion fetch failed:", err);
      }
    }, SUGGEST_LIMIT_DEBOUNCE_MS);

    return () => clearTimeout(debounceRef.current);
  }, [query]);

  // close the dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setShowSuggest(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const goToSearch = (term) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    setShowSuggest(false);
    navigate(`/s/${encodeURIComponent(trimmed)}`);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    goToSearch(query);
  };

  const selectSuggestion = (text) => {
    setQuery(text);
    goToSearch(text);
  };

  const handleDeleteSuggestion = async (e, id) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      const res = await fetch(`/api/v1/search/searchId/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setSuggestOwn((prev) => prev.filter((s) => s._id !== id));
      }
    } catch (err) {
      console.error("Failed to delete search history:", err);
    }
  };

  const handleKeyDown = (e) => {
    if (!showSuggest || combinedList.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % combinedList.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + combinedList.length) % combinedList.length);
    } else if (e.key === "Enter") {
      if (activeIndex >= 0 && combinedList[activeIndex]) {
        e.preventDefault();
        selectSuggestion(combinedList[activeIndex].searchContent);
      }
    } else if (e.key === "Escape") {
      setShowSuggest(false);
    }
  };

  const handleLogout = async () => {
    try {
      const res = await fetch("/api/v1/user/logout", {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        Cookies.remove("userId");
        setTimeout(() => navigate("/login"), 800);
      }
    } catch (err) {
      alert("Logout failed");
    }
  };

  return (
    <header className="header-container">
      {/* ---- LEFT ---- */}
      <Link to="/" className="header-logo">
        <IconPlay size={20} />
        <span>VidSphere</span>
      </Link>

      {/* ---- CENTER (search) ---- */}
      <form className="header-search-wrapper" onSubmit={handleSearch} ref={wrapperRef} autoComplete="off">
        <div className="header-search">
          <input
            type="text"
            placeholder="Search videos, channels..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => combinedList.length > 0 && setShowSuggest(true)}
            onKeyDown={handleKeyDown}
          />
          <button type="submit" aria-label="Search">
            <IconSearch size={18} />
          </button>
        </div>

        {showSuggest && combinedList.length > 0 && (
          <ul className="header-suggest-dropdown">
            {suggestOwn.map((item, i) => (
              <li
                key={item._id}
                className={`header-suggest-item ${activeIndex === i ? "active" : ""}`}
                onClick={() => selectSuggestion(item.searchContent)}
                onMouseEnter={() => setActiveIndex(i)}
              >
                <IconHistory size={15} className="header-suggest-icon" />
                <span className="header-suggest-text">{item.searchContent}</span>
                <button
                  type="button"
                  className="header-suggest-remove"
                  onClick={(e) => handleDeleteSuggestion(e, item._id)}
                  aria-label="Remove from search history"
                  title="Remove from search history"
                >
                  <IconClose size={13} />
                </button>
              </li>
            ))}

            {suggestOwn.length > 0 && suggestOthers.length > 0 && (
              <li className="header-suggest-divider" aria-hidden="true" />
            )}

            {suggestOthers.map((item, i) => {
              const idx = suggestOwn.length + i;
              return (
                <li
                  key={`other-${item.searchContent}`}
                  className={`header-suggest-item ${activeIndex === idx ? "active" : ""}`}
                  onClick={() => selectSuggestion(item.searchContent)}
                  onMouseEnter={() => setActiveIndex(idx)}
                >
                  <IconSearch size={15} className="header-suggest-icon" />
                  <span className="header-suggest-text">{item.searchContent}</span>
                </li>
              );
            })}
          </ul>
        )}
      </form>

      {/* ---- RIGHT ---- */}
      <nav className="header-right">
        <button className="header-signup-btn" onClick={handleLogout}>
          <IconLogOut size={17} />
          <span>Sign out</span>
        </button>
      </nav>
    </header>
  );
};

export default Header;
