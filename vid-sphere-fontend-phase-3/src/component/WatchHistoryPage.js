// WatchHistoryPage.js
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from "react-router-dom";
import { IconClose } from "./Icon";
import usePageTitle from "../hooks/usePageTitle";
import './css/WatchHistoryPage.css';

// Helper: format seconds → mm:ss
const formatDuration = (seconds) => {
  if (!seconds) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// Helper: relative time
const timeAgo = (dateString) => {
  const now = new Date();
  const past = new Date(dateString);
  const diffInMs = now - past;
  const diffInSec = Math.floor(diffInMs / 1000);

  if (diffInSec < 60) return 'just now';
  if (diffInSec < 3600) return `${Math.floor(diffInSec / 60)} minutes ago`;
  if (diffInSec < 86400) return `${Math.floor(diffInSec / 3600)} hours ago`;
  if (diffInSec < 604800) return `${Math.floor(diffInSec / 86400)} days ago`;
  if (diffInSec < 2592000) return `${Math.floor(diffInSec / 604800)} weeks ago`;
  return `${Math.floor(diffInSec / 2592000)} months ago`;
};

const SKELETON_COUNT = 5;

const SkeletonRow = () => (
  <li className="wth-video-listing-card wth-skeleton-card" aria-hidden="true">
    <div className="wth-video-thumbnail">
      <div className="wth-skeleton wth-skeleton-thumb" />
    </div>
    <div className="wth-video-info">
      <div className="wth-skeleton wth-skeleton-line wth-skeleton-title" />
      <div className="wth-skeleton-channel-row">
        <div className="wth-skeleton wth-skeleton-avatar" />
        <div className="wth-skeleton wth-skeleton-line wth-skeleton-channel-name" />
      </div>
      <div className="wth-skeleton wth-skeleton-line wth-skeleton-meta" />
    </div>
  </li>
);

const WatchHistoryPage = () => {
  usePageTitle('Watch History');

  const [history, setHistory] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  // refs mirror the latest state so the IntersectionObserver callback
  // (set up once) never acts on stale values. loadingRef is set directly
  // inside fetchHistory (not synced from the `loading` state via an effect)
  // since `loading` starts true for the initial skeleton, and an effect
  // syncing it would run before the mount-fetch effect and block it.
  const loadingRef = useRef(false);
  const hasNextPageRef = useRef(false);
  const pageRef = useRef(page);
  const containerRef = useRef(null);
  const sentinelRef = useRef(null);

  useEffect(() => {
    hasNextPageRef.current = !!pagination?.hasNextPage;
  }, [pagination]);
  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  // Fetch watch history
  const fetchHistory = useCallback(async (pageNum = 1, append = false) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);

    try {
      const res = await fetch(
        `/api/v1/user/history?page=${pageNum}&limit=5`,
        {
          method: 'GET',
          credentials: 'include',
        }
      );

      if (!res.ok) throw new Error('Failed to fetch history');

      const json = await res.json();

      if (json.success) {
        const newVideos = json.data.videos || [];
        const newPagination = json.data.pagination;

        setHistory((prev) => (append ? [...prev, ...newVideos] : newVideos));
        setPagination(newPagination);
        setPage(pageNum);
      }
    } catch (err) {
      alert('Error loading history: ' + err.message);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, []);

  // initial load
  useEffect(() => {
    fetchHistory(1);
  }, [fetchHistory]);

  // infinite scroll: fetch the next page whenever the sentinel enters view
  useEffect(() => {
    const node = sentinelRef.current;
    const root = containerRef.current;
    if (!node || !root) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPageRef.current && !loadingRef.current) {
          fetchHistory(pageRef.current + 1, true);
        }
      },
      { root, rootMargin: "400px 0px", threshold: 0 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [fetchHistory]);

  // Remove single video from history
  const removeFromHistory = async (videoId) => {
    try {
      const res = await fetch(`/api/v1/user/history/${videoId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (res.ok) {
        setHistory((prev) => prev.filter((item) => item._id !== videoId));
      } else {
        alert('Failed to remove video');
      }
    } catch (err) {
      alert('Error removing video');
    }
  };

  // Clear all history
  const clearHistory = async () => {
    if (!window.confirm('Are you sure you want to clear all watch history?')) return;

    try {
      const res = await fetch('/api/v1/user/clearhistory', {
        method: 'DELETE',
        credentials: 'include',
      });

      if (res.ok) {
        setHistory([]);
        setPagination(null);
      } else {
        alert('Failed to clear history');
      }
    } catch (err) {
      alert('Error clearing history');
    }
  };

  const initialLoading = loading && history.length === 0;

  return (
    <div className="wth-container" ref={containerRef}>
      {/* Header */}
      <div className="wth-header">
        <h1 className="wth-title">Watch history</h1>
        <button
          onClick={clearHistory}
          className="wth-clear-btn"
          disabled={history.length === 0 || loading}
        >
          Clear all watch history
        </button>
      </div>

      {/* Main Content */}
      {initialLoading ? (
        <ul className="wth-video-listing">
          {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
            <SkeletonRow key={`skeleton-${i}`} />
          ))}
        </ul>
      ) : history.length === 0 ? (
        <div className="wth-empty">
          <p>Your watch history is empty.</p>
        </div>
      ) : (
        <ul className="wth-video-listing">
          {history.map((item) => (
            <li key={item._id} className="wth-video-listing-card">
              <Link to={`/video/${item._id}`}>
                <div className="wth-video-thumbnail">
                  <img src={item.thumbnail} alt={item.title} />
                  <span className="wth-video-length">
                    {formatDuration(item.duration)}
                  </span>
                </div>
              </Link>
              <div className="wth-video-info">
                <h3 className="wth-video-title">{item.title}</h3>

                <Link to={`/channel/${item.owner?._id}`} className="wth-channel-link">
                  <div className="wth-channel-row">
                    <img
                      src={item.owner?.avatar}
                      alt={item.owner?.username || "Unknown"}
                      className="wth-channel-avatar"
                    />
                    <p className="wth-video-channel">{item.owner?.username || "Unknown"}</p>
                  </div>
                </Link>

                <p className="wth-video-details">
                  {item.views} views • {timeAgo(item.createdAt)}
                </p>
              </div>

              {/* Remove Button */}
              <button
                className="wth-remove-btn"
                onClick={() => removeFromHistory(item._id)}
                title="Remove from history"
                aria-label="Remove from history"
              >
                <IconClose size={15} />
              </button>
            </li>
          ))}

          {/* infinite-scroll loading skeleton */}
          {loading &&
            Array.from({ length: 3 }).map((_, i) => (
              <SkeletonRow key={`skeleton-more-${i}`} />
            ))}
        </ul>
      )}

      {/* End of list message */}
      {!loading && history.length > 0 && !pagination?.hasNextPage && (
        <p className="wth-no-more">You've reached the end!</p>
      )}

      {/* Invisible trigger for infinite scroll */}
      <div ref={sentinelRef} className="wth-scroll-sentinel" />
    </div>
  );
};

export default WatchHistoryPage;
