import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { IconSearch, IconUsers } from "./Icon";
import usePageTitle from "../hooks/usePageTitle";
import "./css/SubscribedChannel.css";

const timeAgo = (dateString) => {
  const now = new Date();
  const past = new Date(dateString);
  const diffInSec = Math.floor((now - past) / 1000);
  const intervals = [
    { label: "year", sec: 31536000 },
    { label: "month", sec: 2592000 },
    { label: "day", sec: 86400 },
    { label: "hour", sec: 3600 },
    { label: "minute", sec: 60 },
  ];
  for (const interval of intervals) {
    const count = Math.floor(diffInSec / interval.sec);
    if (count > 0) return `${count} ${interval.label}${count > 1 ? "s" : ""} ago`;
  }
  return "Just now";
};

const formatDuration = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const formatViews = (views) => {
  if (views >= 1_000_000) return `${(views / 1_000_000).toFixed(1)}M`;
  if (views >= 1_000) return `${(views / 1_000).toFixed(1)}K`;
  return (views || 0).toLocaleString();
};

const FEED_SKELETON_COUNT = 8;
const CHANNEL_SKELETON_COUNT = 6;

const FeedSkeletonCard = () => (
  <li className="subc-video-card" aria-hidden="true">
    <div className="subc-video-thumb">
      <div className="vs-skeleton" style={{ position: "absolute", inset: 0 }} />
    </div>
    <div className="vs-skeleton" style={{ width: "85%", height: 14, borderRadius: 6, marginTop: 12 }} />
    <div className="vs-skeleton" style={{ width: "55%", height: 14, borderRadius: 6, marginTop: 8 }} />
  </li>
);

const ChannelSkeletonCard = () => (
  <div className="subc-channel-card subc-channel-card--skeleton" aria-hidden="true">
    <div className="vs-skeleton" style={{ width: 72, height: 72, borderRadius: "50%", flexShrink: 0 }} />
    <div className="subc-info" style={{ width: "100%" }}>
      <div className="vs-skeleton" style={{ width: "70%", height: 16, borderRadius: 6 }} />
      <div className="vs-skeleton" style={{ width: "50%", height: 12, borderRadius: 6, marginTop: 10 }} />
    </div>
  </div>
);

const SubscribedChannel = () => {
  usePageTitle('Subscriptions');

  const [activeTab, setActiveTab] = useState("feed"); // 'feed' | 'channels'

  /* ---------------- channels tab ---------------- */
  const [channels, setChannels] = useState([]);
  const [totalSubscribed, setTotalSubscribed] = useState(0);
  const [channelsLoading, setChannelsLoading] = useState(true);
  const [channelsError, setChannelsError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchSubscribedChannels = async () => {
    try {
      setChannelsLoading(true);
      const res = await fetch("/api/v1/subscriptions/getSubscribedChannel", {
        method: "GET",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setChannels(data.data.channels);
        setTotalSubscribed(data.data.totalSubscribed);
      } else {
        setChannelsError("Failed to load your subscriptions");
      }
    } catch (err) {
      setChannelsError("Network error. Please try again.");
    } finally {
      setChannelsLoading(false);
    }
  };

  const handleUnsubscribe = async (channelId) => {
    try {
      const res = await fetch(`/api/v1/subscriptions/c/${channelId}`, {
        method: "POST",
        credentials: "include",
      });
      const result = await res.json();
      if (result.success) {
        setChannels((prev) => prev.filter((item) => item.channel !== channelId));
        setTotalSubscribed((prev) => prev - 1);
      } else {
        alert("Could not unsubscribe. Try again.");
      }
    } catch (err) {
      alert("Something went wrong!");
    }
  };

  useEffect(() => {
    fetchSubscribedChannels();
  }, []);

  const filteredChannels = channels.filter((item) => {
    const channel = item.channelDetails?.[0];
    if (!channel) return false;
    return channel.username.toLowerCase().includes(searchQuery.trim().toLowerCase());
  });

  /* ---------------- latest videos feed tab (infinite scroll) ---------------- */
  const [videos, setVideos] = useState([]);
  const [feedPage, setFeedPage] = useState(1);
  const [feedLoading, setFeedLoading] = useState(false);
  const [feedHasNextPage, setFeedHasNextPage] = useState(true);
  const [feedError, setFeedError] = useState(null);
  const [feedEmptyMessage, setFeedEmptyMessage] = useState(null);

  const feedLimit = 12;

  const loadingRef = useRef(false);
  const hasNextPageRef = useRef(true);
  const pageRef = useRef(1);
  const activeTabRef = useRef(activeTab);
  const containerRef = useRef(null);
  const sentinelRef = useRef(null);

  useEffect(() => {
    hasNextPageRef.current = feedHasNextPage;
  }, [feedHasNextPage]);
  useEffect(() => {
    pageRef.current = feedPage;
  }, [feedPage]);
  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  const fetchFeed = useCallback(async (pageNum = 1, reset = false) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setFeedLoading(true);
    setFeedError(null);

    try {
      const res = await fetch(
        `/api/v1/subscriptions/feed?page=${pageNum}&limit=${feedLimit}`,
        { method: "GET", credentials: "include" }
      );
      if (!res.ok) throw new Error("Failed to load subscription feed");
      const result = await res.json();

      if (result.success && Array.isArray(result.data?.videos)) {
        if (result.data.videos.length === 0 && pageNum === 1) {
          setFeedEmptyMessage(result.message || "No videos from your subscriptions yet");
        } else {
          setFeedEmptyMessage(null);
        }
        setVideos((prev) => (reset ? result.data.videos : [...prev, ...result.data.videos]));
        setFeedHasNextPage(result.data.hasNextPage === true);
        setFeedPage(pageNum);
      }
    } catch (err) {
      setFeedError(err.message);
    } finally {
      loadingRef.current = false;
      setFeedLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchFeed(1, true);
  }, [fetchFeed]);

  useEffect(() => {
    const node = sentinelRef.current;
    const root = containerRef.current;
    if (!node || !root) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0].isIntersecting &&
          activeTabRef.current === "feed" &&
          hasNextPageRef.current &&
          !loadingRef.current
        ) {
          fetchFeed(pageRef.current + 1);
        }
      },
      { root, rootMargin: "400px 0px", threshold: 0 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [fetchFeed]);

  return (
    <div className="subc-container" ref={containerRef}>
      <div className="subc-header">
        <div>
          <h1 className="subc-title">Subscriptions</h1>
          <p className="subc-count">{totalSubscribed} channel{totalSubscribed !== 1 ? "s" : ""}</p>
        </div>
      </div>

      <div className="subc-tabs">
        <button
          className={`subc-tab ${activeTab === "feed" ? "active" : ""}`}
          onClick={() => setActiveTab("feed")}
        >
          Latest Videos
        </button>
        <button
          className={`subc-tab ${activeTab === "channels" ? "active" : ""}`}
          onClick={() => setActiveTab("channels")}
        >
          Channels
        </button>
      </div>

      {/* ---------------- LATEST VIDEOS TAB ---------------- */}
      {activeTab === "feed" && (
        <>
          {feedError && <div className="subc-error">{feedError}</div>}

          {feedLoading && videos.length === 0 && !feedError && (
            <ul className="subc-video-grid">
              {Array.from({ length: FEED_SKELETON_COUNT }).map((_, i) => (
                <FeedSkeletonCard key={`feed-sk-${i}`} />
              ))}
            </ul>
          )}

          {feedEmptyMessage && videos.length === 0 && !feedLoading && (
            <div className="subc-empty">
              <IconUsers size={30} />
              <p>{feedEmptyMessage}</p>
              <Link to="/" className="subc-discover-btn">Discover channels</Link>
            </div>
          )}

          {videos.length > 0 && (
            <ul className="subc-video-grid">
              {videos.map((video) => (
                <li key={video._id} className="subc-video-card">
                  <Link to={`/video/${video._id}`} className="subc-video-link">
                    <div className="subc-video-thumb">
                      <img src={video.thumbnail} alt={video.title} loading="lazy" />
                      <span className="subc-video-length">{formatDuration(video.duration)}</span>
                    </div>
                    <h3 className="subc-video-title">{video.title}</h3>
                  </Link>
                  <Link to={`/channel/${video.owner?._id}`} className="subc-video-channel-row">
                    <img
                      src={video.owner?.avatar}
                      alt={video.owner?.username || "Unknown"}
                      className="subc-video-channel-avatar"
                    />
                    <span className="subc-video-channel-name">{video.owner?.username || "Unknown"}</span>
                  </Link>
                  <p className="subc-video-meta">
                    {formatViews(video.views)} views • {timeAgo(video.createdAt)}
                  </p>
                </li>
              ))}
              {feedLoading &&
                Array.from({ length: 4 }).map((_, i) => (
                  <FeedSkeletonCard key={`feed-sk-more-${i}`} />
                ))}
            </ul>
          )}

          {!feedHasNextPage && videos.length > 0 && (
            <p className="subc-no-more">You've reached the end!</p>
          )}
        </>
      )}

      {/* ---------------- CHANNELS TAB ---------------- */}
      {activeTab === "channels" && (
        <>
          <div className="subc-search-wrap">
            <IconSearch size={16} />
            <input
              type="text"
              placeholder="Search your subscriptions"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="subc-search-input"
            />
          </div>

          {channelsError && <div className="subc-error">{channelsError}</div>}

          {channelsLoading && (
            <div className="subc-channel-grid">
              {Array.from({ length: CHANNEL_SKELETON_COUNT }).map((_, i) => (
                <ChannelSkeletonCard key={`ch-sk-${i}`} />
              ))}
            </div>
          )}

          {!channelsLoading && channels.length === 0 && (
            <div className="subc-empty">
              <IconUsers size={30} />
              <p>You haven't subscribed to any channels yet.</p>
              <Link to="/" className="subc-discover-btn">Discover channels</Link>
            </div>
          )}

          {!channelsLoading && channels.length > 0 && filteredChannels.length === 0 && (
            <div className="subc-empty">
              <p>No subscriptions match "{searchQuery}"</p>
            </div>
          )}

          {!channelsLoading && filteredChannels.length > 0 && (
            <div className="subc-channel-grid">
              {filteredChannels.map((item) => {
                const channel = item.channelDetails[0];
                return (
                  <div key={item.channel} className="subc-channel-card">
                    <Link to={`/channel/${channel._id}`} className="subc-channel-link">
                      <img src={channel.avatar} alt={channel.username} className="subc-avatar" />
                      <div className="subc-info">
                        <h3 className="subc-username">{channel.username}</h3>
                        <div className="subc-stats">
                          <span>{channel.totalVideos} videos</span>
                          <span>•</span>
                          <span>{channel.totalSubscribers} subscribers</span>
                        </div>
                      </div>
                    </Link>

                    <button
                      onClick={() => handleUnsubscribe(item.channel)}
                      className="subc-unsubscribe-btn"
                    >
                      Unsubscribe
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* infinite scroll trigger (only acts while the Latest Videos tab is active) */}
      <div ref={sentinelRef} className="subc-scroll-sentinel" />
    </div>
  );
};

export default SubscribedChannel;
