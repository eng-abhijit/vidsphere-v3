import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { IconSearch, IconHeart, IconHeartFilled } from "./Icon";
import usePageTitle from "../hooks/usePageTitle";
import "./css/LikeVideos.css";

const timeAgo = (dateString) => {
  if (!dateString) return "";
  const now = new Date();
  const past = new Date(dateString);
  const diffInSec = Math.floor((now - past) / 1000);
  if (diffInSec < 60) return "just now";
  if (diffInSec < 3600) return `${Math.floor(diffInSec / 60)} minutes ago`;
  if (diffInSec < 86400) return `${Math.floor(diffInSec / 3600)} hours ago`;
  if (diffInSec < 604800) return `${Math.floor(diffInSec / 86400)} days ago`;
  if (diffInSec < 2592000) return `${Math.floor(diffInSec / 604800)} weeks ago`;
  return `${Math.floor(diffInSec / 2592000)} months ago`;
};

const formatDuration = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const SKELETON_COUNT = 6;

const LikeRowSkeleton = () => (
  <li className="likev-row likev-row--skeleton" aria-hidden="true">
    <div className="likev-thumbnail-wrapper">
      <div className="vs-skeleton" style={{ position: "absolute", inset: 0 }} />
    </div>
    <div className="likev-info">
      <div className="vs-skeleton" style={{ width: "70%", height: 15, borderRadius: 6 }} />
      <div className="likev-channel-info" style={{ marginTop: 10 }}>
        <div className="vs-skeleton" style={{ width: 24, height: 24, borderRadius: "50%" }} />
        <div className="vs-skeleton" style={{ width: 100, height: 11, borderRadius: 6 }} />
      </div>
      <div className="vs-skeleton" style={{ width: "40%", height: 11, borderRadius: 6, marginTop: 8 }} />
    </div>
  </li>
);

const LikeVideos = () => {
  usePageTitle('Liked Videos');

  const [likedVideos, setLikedVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchLikedVideos = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/v1/videos/getLikeVideos", {
        method: "GET",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setLikedVideos(data.data);
      } else {
        setError("Failed to load liked videos");
      }
    } catch (err) {
      setError("Something went wrong");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUnlike = async (videoId) => {
    try {
      const res = await fetch(
        `/api/v1/likes/toggle/v/${videoId}`,
        { method: "POST", credentials: "include" }
      );
      const result = await res.json();
      if (result.success && result.data.isLiked === false) {
        setLikedVideos((prev) => prev.filter((item) => item.video !== videoId));
      } else {
        alert("Could not unlike the video");
      }
    } catch (err) {
      alert("Error occurred");
      console.error(err);
    }
  };

  useEffect(() => {
    fetchLikedVideos();
  }, []);

  const query = searchQuery.trim().toLowerCase();
  const filteredVideos = likedVideos.filter((item) => {
    if (!query) return true;
    const video = item.details?.[0];
    if (!video) return false;
    const owner = video.ownerDetails?.[0];

    const inTitle = video.title?.toLowerCase().includes(query);
    const inDescription = video.description?.toLowerCase().includes(query);
    const inChannel = owner?.username?.toLowerCase().includes(query);
    const inTags = (video.metaTag || []).some((tag) => tag.toLowerCase().includes(query));

    return inTitle || inDescription || inChannel || inTags;
  });

  return (
    <div className="likev-container">
      <div className="likev-header">
        <div>
          <h1 className="likev-title">Liked Videos</h1>
          <p className="likev-count">{likedVideos.length} video{likedVideos.length !== 1 ? "s" : ""}</p>
        </div>
      </div>

      <div className="likev-search-wrap">
        <IconSearch size={16} />
        <input
          type="text"
          placeholder="Search by title, description, tag or channel..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="likev-search-input"
        />
      </div>

      {error && <div className="likev-error">{error}</div>}

      {loading && (
        <ul className="likev-list">
          {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
            <LikeRowSkeleton key={`likev-sk-${i}`} />
          ))}
        </ul>
      )}

      {!loading && likedVideos.length === 0 && !error && (
        <div className="likev-empty">
          <IconHeart size={30} />
          <p>You haven't liked any videos yet.</p>
        </div>
      )}

      {!loading && likedVideos.length > 0 && filteredVideos.length === 0 && (
        <div className="likev-empty">
          <p>No liked videos match "{searchQuery}"</p>
        </div>
      )}

      {!loading && filteredVideos.length > 0 && (
        <ul className="likev-list">
          {filteredVideos.map((item) => {
            const video = item.details[0];
            const owner = video.ownerDetails[0];

            return (
              <li key={item.video} className="likev-row">
                <Link to={`/video/${item.video}`} className="likev-thumbnail-link">
                  <div className="likev-thumbnail-wrapper">
                    <img src={video.thumbnail} alt={video.title} className="likev-thumbnail" />
                    <span className="likev-duration">{formatDuration(video.duration)}</span>
                  </div>
                </Link>

                <div className="likev-info">
                  <Link to={`/video/${item.video}`} className="likev-title-link">
                    <h3 className="likev-video-title">{video.title}</h3>
                  </Link>

                  <Link to={`/channel/${owner._id}`} className="likev-channel-link">
                    <img src={owner.avatar} alt={owner.username} className="likev-channel-avatar" />
                    <span className="likev-channel-name">{owner.username}</span>
                  </Link>

                  <div className="likev-stats">
                    <span>{video.views} views</span>
                    {video.createdAt && (
                      <>
                        <span>•</span>
                        <span>{timeAgo(video.createdAt)}</span>
                      </>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => handleUnlike(item.video)}
                  className="likev-unlike-btn"
                  title="Unlike"
                >
                  <IconHeartFilled size={16} />
                  <span>Unlike</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default LikeVideos;
