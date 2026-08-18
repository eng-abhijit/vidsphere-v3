// UploadVideo.jsx
import React, { useState, useEffect, useRef } from 'react';
import { IconUpload, IconClose, IconCheck } from './Icon';
import usePageTitle from '../hooks/usePageTitle';
import './css/UploadVideo.css';

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB
const MAX_FILE_SIZE_LABEL = '25MB';

const UploadToast = ({ status, message, onHide }) => {
  useEffect(() => {
    const timer = setTimeout(onHide, 3000);
    return () => clearTimeout(timer);
  }, [onHide]);

  const base = 'upv-upload-toast';
  const type = status === 'success' ? 'success' : 'error';

  return (
    <div className={`${base} ${base}--${type}`}>
      {status === 'success' && (message || 'Video uploaded successfully!')}
      {status === 'error' && (message || 'Something went wrong.')}
    </div>
  );
};

const formatBytes = (bytes) => {
  if (!bytes) return '0 MB';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const UploadVideo = () => {
  usePageTitle('Upload Video');

  const [file, setFile] = useState(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState(null);
  const [thumbnail, setThumbnail] = useState(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [published, setPublished] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Upload feedback
  const [uploadStatus, setUploadStatus] = useState(null); // null | 'uploading' | 'success' | 'error'
  const [toastMessage, setToastMessage] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);

  // Tags System
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);

  const xhrRef = useRef(null);

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
      if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
      xhrRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hideToast = () => {
    setUploadStatus((prev) => (prev === 'uploading' ? prev : null));
    setToastMessage('');
  };

  const validateAndSetFile = (selectedFile) => {
    if (!selectedFile) return;

    if (!selectedFile.type.startsWith('video/')) {
      alert('Please select a valid video file.');
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      alert(`File size must be ${MAX_FILE_SIZE_LABEL} or less.`);
      return;
    }

    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setFile(selectedFile);
    setVideoPreviewUrl(URL.createObjectURL(selectedFile));
  };

  const handleFileChange = (e) => {
    validateAndSetFile(e.target.files[0]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    validateAndSetFile(e.dataTransfer.files?.[0]);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (uploadStatus === 'uploading') return;
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const clearVideo = () => {
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setFile(null);
    setVideoPreviewUrl(null);
    const input = document.getElementById('upv-video-upload');
    if (input) input.value = '';
  };

  const handleThumbnailChange = (e) => {
    const selected = e.target.files[0];
    if (!selected) return;
    if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
    setThumbnail(selected);
    setThumbnailPreviewUrl(URL.createObjectURL(selected));
  };

  // Uploads with real progress tracking via XHR (fetch can't report upload progress)
  const uploadWithProgress = (url, formData) =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhrRef.current = xhr;
      xhr.open('POST', url, true);
      xhr.withCredentials = true;

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          setUploadProgress(Math.round((event.loaded / event.total) * 100));
        }
      };

      xhr.onload = () => {
        let result;
        try {
          result = JSON.parse(xhr.responseText);
        } catch (err) {
          reject(new Error('Unexpected server response'));
          return;
        }
        if (xhr.status >= 200 && xhr.status < 300 && result.success) {
          resolve(result);
        } else {
          reject(new Error(result.message || 'Upload failed'));
        }
      };

      xhr.onerror = () => reject(new Error('Network error. Please try again.'));
      xhr.onabort = () => reject(new Error('Upload cancelled'));

      xhr.send(formData);
    });

  const handleCancelUpload = () => {
    xhrRef.current?.abort();
  };

  const resetForm = () => {
    clearVideo();
    if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
    setThumbnail(null);
    setThumbnailPreviewUrl(null);
    setTitle('');
    setDescription('');
    setPublished(false);
    setSelectedCategory('');
    setSelectedTags([]);
    const thumbInput = document.getElementById('upv-thumbnail-input');
    if (thumbInput) thumbInput.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!file) {
      setUploadStatus('error');
      setToastMessage('Please select a video file.');
      return;
    }

    if (!selectedCategory || selectedTags.length === 0) {
      setUploadStatus('error');
      setToastMessage('Please select a category and at least one tag.');
      return;
    }

    setUploadStatus('uploading');
    setUploadProgress(0);
    setToastMessage('');

    const data = new FormData();
    data.append('videoFile', file);
    if (thumbnail) data.append('thumbnail', thumbnail);
    data.append('title', title);
    data.append('description', description);
    data.append('isPublished', published);
    data.append('meta_tag', JSON.stringify(selectedTags)); // Send as JSON string

    try {
      await uploadWithProgress('/api/v1/videos', data);
      setUploadStatus('success');
      setToastMessage('Video uploaded successfully!');
      resetForm();
    } catch (err) {
      setUploadStatus('error');
      setToastMessage(err.message || 'Upload failed. Please try again.');
    }
  };

  // Categories & Tags Data
  const categories = [
    { id: '1', name: 'Food & Cooking', tags: ['food', 'cooking', 'recipe', 'street food', 'food vlog', 'food review', 'kitchen hacks', 'baking', 'dessert', 'healthy food', 'breakfast ideas', 'dinner recipes', 'food challenge', 'mukbang', 'restaurant review', 'homemade food', 'food photography'] },
    { id: '2', name: 'Nature & Travel', tags: ['nature', 'wildlife', 'travel vlog', 'forest', 'mountains', 'beach', 'sunrise', 'sunset', 'adventure', 'trekking', 'camping', 'waterfalls', 'drone shot', 'road trip', 'city tour', 'nature relaxation', '4k nature video'] },
    { id: '3', name: 'Technology & Coding', tags: ['coding', 'programming', 'javascript', 'python', 'web development', 'tech review', 'gadgets', 'AI tools', 'machine learning', 'coding tutorial', 'tech news', 'software engineering', 'ethical hacking', 'app development', 'tech comparison', 'how to code'] },
    { id: '4', name: 'Entertainment', tags: ['entertainment', 'comedy', 'funny video', 'meme video', 'reaction video', 'music', 'dance', 'movie review', 'web series', 'standup comedy', 'short film', 'entertainment news', 'parody', 'gaming entertainment'] },
    { id: '5', name: 'Gaming', tags: ['gaming', 'gameplay', 'walkthrough', 'esports', 'live gaming', 'mobile gaming', 'pc gaming', 'game review', 'game tips', 'minecraft', 'gta v', 'bgmi', 'fortnite', 'pubg', 'gaming montage'] },
    { id: '6', name: 'Education & Learning', tags: ['educational', 'study tips', 'motivation', 'exam preparation', 'how to learn', 'e-learning', 'tutorials', 'science facts', 'math tricks', 'history', 'general knowledge', 'language learning'] },
    { id: '7', name: 'Lifestyle & Daily Life', tags: ['lifestyle', 'vlog', 'morning routine', 'night routine', 'fashion', 'skincare', 'fitness', 'daily vlog', 'shopping haul', 'productivity', 'work from home', 'motivation', 'minimalism'] },
    { id: '8', name: 'Business & Finance', tags: ['business', 'entrepreneurship', 'startup', 'finance', 'stock market', 'crypto', 'investing', 'business tips', 'passive income', 'money management', 'trading', 'budget planning'] },
    { id: '9', name: 'Music & Art', tags: ['music', 'beat making', 'singing', 'instrumental', 'cover song', 'dance video', 'painting', 'drawing', 'diy art', 'craft', 'photography'] },
    { id: '10', name: 'Health & Fitness', tags: ['fitness', 'gym', 'workout', 'yoga', 'meditation', 'weight loss', 'muscle building', 'healthy lifestyle', 'mental wellness', 'diet tips'] }
  ];

  const isUploading = uploadStatus === 'uploading';

  return (
    <div className="upv-upload-video-container">
      {/* Toast Notification (success / error only) */}
      {(uploadStatus === 'success' || uploadStatus === 'error') && (
        <UploadToast status={uploadStatus} message={toastMessage} onHide={hideToast} />
      )}

      <div className="upv-page-head">
        <h1 className="upv-page-title">Upload Video</h1>
        <p className="upv-page-subtitle">Videos will be private until you publish them. Max size {MAX_FILE_SIZE_LABEL}.</p>
      </div>

      <form onSubmit={handleSubmit} className="upv-upload-video-form">
      <div className="upv-layout">
      <div className="upv-layout-media">
        {/* Video Drop Zone / Preview */}
        {!file ? (
          <label
            className={`upv-drop-zone ${isDragging ? 'upv-drop-zone--active' : ''}`}
            htmlFor="upv-video-upload"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div className="upv-upload-icon"><IconUpload size={30} /></div>
            <p className="upv-drop-text">Drag and drop a video file to upload</p>
            <p className="upv-drop-subtext">MP4, WebM or MOV up to {MAX_FILE_SIZE_LABEL}</p>
            <button
              type="button"
              className="upv-select-file-btn"
              onClick={() => document.getElementById('upv-video-upload')?.click()}
            >
              Select File
            </button>
            <input
              id="upv-video-upload"
              type="file"
              accept="video/*"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </label>
        ) : (
          <div className="upv-preview-card">
            <video className="upv-video-preview" src={videoPreviewUrl} controls preload="metadata" />
            <div className="upv-preview-meta">
              <div className="upv-preview-info">
                <p className="upv-preview-name">{file.name}</p>
                <p className="upv-preview-size">{formatBytes(file.size)}</p>
              </div>
              {!isUploading && (
                <button type="button" className="upv-preview-remove-btn" onClick={clearVideo}>
                  <IconClose size={14} /> Remove
                </button>
              )}
            </div>

            {isUploading && (
              <div className="upv-progress-card">
                <div className="upv-progress-header">
                  <span>{uploadProgress < 100 ? `Uploading… ${uploadProgress}%` : 'Finalizing upload…'}</span>
                  {uploadProgress < 100 && (
                    <button type="button" className="upv-progress-cancel" onClick={handleCancelUpload}>
                      Cancel
                    </button>
                  )}
                </div>
                <div className="upv-progress-bar-track">
                  <div
                    className={`upv-progress-bar-fill ${uploadProgress === 100 ? 'upv-progress-bar-fill--indeterminate' : ''}`}
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Thumbnail */}
        <label htmlFor="upv-thumbnail-input">Thumbnail*</label>
        <div className="upv-thumbnail-row">
          {thumbnailPreviewUrl ? (
            <img src={thumbnailPreviewUrl} alt="Thumbnail preview" className="upv-thumbnail-thumb" />
          ) : (
            <div className="upv-thumbnail-placeholder">+</div>
          )}
          <div className="upv-thumbnail-btn-wrap">
            <label className="upv-select-file-btn upv-thumbnail-btn">
              {thumbnail ? 'Change Thumbnail' : 'Select Thumbnail'}
              <input
                id="upv-thumbnail-input"
                type="file"
                accept="image/*"
                onChange={handleThumbnailChange}
                style={{ display: 'none' }}
                required={!thumbnail}
              />
            </label>
          </div>
        </div>
      </div>

      <div className="upv-layout-details">
        {/* Title */}
        <label htmlFor="upv-title-input">Title*</label>
        <input
          id="upv-title-input"
          type="text"
          placeholder="Enter video title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        {/* Description */}
        <label htmlFor="upv-description-input">Description*</label>
        <textarea
          id="upv-description-input"
          placeholder="Enter video description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />

        {/* Category Select */}
        <label htmlFor="upv-category-select">Category*</label>
        <select
          id="upv-category-select"
          className="upv-category-select"
          value={selectedCategory}
          onChange={(e) => {
            setSelectedCategory(e.target.value);
            setSelectedTags([]); // Reset tags when category changes
          }}
          required
        >
          <option value="">Select a category</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        {/* Tags Chips (only show if category selected) */}
        {selectedCategory && (
          <div className="upv-tags-section">
            <label className="upv-tags-label">Select Tags*</label>
            <div className="upv-tags-grid">
              {categories
                .find((c) => c.id === selectedCategory)
                ?.tags.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      type="button"
                      key={tag}
                      className={`upv-tag-chip ${active ? 'upv-tag-chip--active' : ''}`}
                      onClick={() =>
                        setSelectedTags((prev) =>
                          active ? prev.filter((t) => t !== tag) : [...prev, tag]
                        )
                      }
                    >
                      {active && <IconCheck size={12} />}
                      {tag}
                    </button>
                  );
                })}
            </div>
            {selectedTags.length === 0 && (
              <p className="upv-tags-warning">Please select at least one tag.</p>
            )}
          </div>
        )}

        {/* Publish Toggle */}
        <label className="upv-publish-label">
          <span className={`upv-switch ${published ? 'upv-switch--on' : ''}`}>
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="upv-publish-checkbox"
            />
            <span className="upv-switch-knob" />
          </span>
          <span className="upv-publish-text">Publish immediately</span>
        </label>

        {/* Submit Button */}
        <button
          className="upv-upload-submit-btn"
          type="submit"
          disabled={isUploading}
        >
          {isUploading && <span className="upv-btn-spinner" />}
          {isUploading ? 'Uploading…' : 'Upload Video'}
        </button>
      </div>
      </div>
      </form>
    </div>
  );
};

export default UploadVideo;
