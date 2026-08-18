import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { IconSearch, IconEdit, IconTrash, IconComment } from "./Icon";
import usePageTitle from "../hooks/usePageTitle";
import "./css/CommentVideos.css";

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

const formatDuration = (sec) => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
};

const SKELETON_COUNT = 5;

const CommentRowSkeleton = () => (
  <li className="comv-row comv-row--skeleton" aria-hidden="true">
    <div className="comv-thumb-wrapper">
      <div className="vs-skeleton" style={{ position: "absolute", inset: 0 }} />
    </div>
    <div className="comv-details">
      <div className="vs-skeleton" style={{ width: "55%", height: 15, borderRadius: 6 }} />
      <div className="vs-skeleton" style={{ width: "100%", height: 46, borderRadius: 10, marginTop: 10 }} />
    </div>
  </li>
);

const CommentVideos = () => {
  usePageTitle('My Comments');

  const [comments, setComments] = useState([]);
  const [totalComments, setTotalComments] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState("");
  const [editContent, setEditContent] = useState("");

  const fetchMyComments = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/v1/comment/getAllComments", {
        method: "GET",
        credentials: "include",
      });
      const data = await res.json();

      if (data.success) {
        setComments(data.data.allcomments);
        setTotalComments(data.data.totalComments);
      } else {
        setError("Failed to load comments");
      }
    } catch (err) {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (commentId, currentContent) => {
    setEditingCommentId(commentId);
    setEditContent(currentContent);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingCommentId("");
    setEditContent("");
  };

  const handleUpdateComment = async () => {
    if (!editContent.trim()) {
      alert("Comment cannot be empty");
      return;
    }

    try {
      const res = await fetch(
        `/api/v1/comment/editComment/${editingCommentId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ content: editContent }),
        }
      );

      const result = await res.json();

      if (result.success) {
        setComments((prev) =>
          prev.map((c) =>
            c._id === editingCommentId ? { ...c, content: editContent } : c
          )
        );
        closeModal();
      } else {
        alert("Failed to update comment");
      }
    } catch (err) {
      alert("Error updating comment");
    }
  };

  const handleDelete = async (commentId) => {
    try {
      const res = await fetch(
        `/api/v1/comment/deleteComments/${commentId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );
      const result = await res.json();

      if (result.success) {
        setComments((prev) => prev.filter((c) => c._id !== commentId));
        setTotalComments((prev) => prev - 1);
      }
    } catch (err) {
      alert("Delete failed");
    }
  };

  useEffect(() => {
    fetchMyComments();
  }, []);

  const query = searchQuery.trim().toLowerCase();
  const filteredComments = comments.filter((item) => {
    if (!query) return true;
    const video = item.videoDetails?.[0];
    const inVideoTitle = video?.title?.toLowerCase().includes(query);
    const inComment = item.content?.toLowerCase().includes(query);
    return inVideoTitle || inComment;
  });

  return (
    <div className="comv-container">
      <div className="comv-header">
        <h1 className="comv-title">My Comments</h1>
        <p className="comv-count">{totalComments} comment{totalComments !== 1 ? "s" : ""}</p>
      </div>

      <div className="comv-search-wrap">
        <IconSearch size={16} />
        <input
          type="text"
          placeholder="Search by comment or video title..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="comv-search-input"
        />
      </div>

      {error && <div className="comv-error">{error}</div>}

      {loading && (
        <ul className="comv-list">
          {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
            <CommentRowSkeleton key={`comv-sk-${i}`} />
          ))}
        </ul>
      )}

      {!loading && comments.length === 0 && !error && (
        <div className="comv-empty">
          <IconComment size={30} />
          <p>You haven't commented on any videos yet.</p>
        </div>
      )}

      {!loading && comments.length > 0 && filteredComments.length === 0 && (
        <div className="comv-empty">
          <p>No comments match "{searchQuery}"</p>
        </div>
      )}

      {!loading && filteredComments.length > 0 && (
        <ul className="comv-list">
          {filteredComments.map((item) => {
            const video = item.videoDetails[0];

            return (
              <li key={item._id} className="comv-row">
                <Link to={`/video/${video._id}`} className="comv-thumb-link">
                  <div className="comv-thumb-wrapper">
                    <img src={video.thumbnail} alt={video.title} className="comv-thumb" />
                    <span className="comv-duration">{formatDuration(video.duration)}</span>
                  </div>
                </Link>

                <div className="comv-details">
                  <Link to={`/video/${video._id}`} className="comv-video-title">
                    {video.title}
                  </Link>

                  <div className="comv-comment-box">
                    <p className="comv-comment-text">{item.content}</p>
                    {item.createdAt && <span className="comv-comment-time">{timeAgo(item.createdAt)}</span>}
                  </div>

                  <div className="comv-actions">
                    <button onClick={() => openEditModal(item._id, item.content)} className="comv-edit-btn">
                      <IconEdit size={14} />
                      <span>Edit</span>
                    </button>
                    <button onClick={() => handleDelete(item._id)} className="comv-delete-btn">
                      <IconTrash size={14} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Edit Modal */}
      {isModalOpen && (
        <div className="comv-modal-overlay" onClick={closeModal}>
          <div className="comv-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Edit Comment</h3>
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="comv-edit-textarea"
              rows="4"
              placeholder="Write your updated comment..."
              autoFocus
            />
            <div className="comv-modal-actions">
              <button onClick={closeModal} className="comv-cancel-btn">
                Cancel
              </button>
              <button onClick={handleUpdateComment} className="comv-save-btn">
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CommentVideos;
