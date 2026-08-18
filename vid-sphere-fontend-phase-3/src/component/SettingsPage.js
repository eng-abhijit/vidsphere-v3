import React, { useState, useEffect } from "react";
import Cookies from "js-cookie";
import "./css/SettingsPage.css";
import { useNavigate } from "react-router-dom";
import { IconUpload, IconLogOut } from "./Icon";
import usePageTitle from "../hooks/usePageTitle";

const SettingsSkeleton = () => (
  <div className="set-container" aria-hidden="true">
    <div className="set-profile-card">
      <div className="vs-skeleton" style={{ height: 200, width: "100%" }} />
      <div className="set-profile-header-row">
        <div className="vs-skeleton" style={{ width: 128, height: 128, borderRadius: "50%", border: "4px solid var(--vs-bg, #0f0f0f)", flexShrink: 0 }} />
        <div className="set-profile-identity">
          <div className="vs-skeleton" style={{ width: 160, height: 20, borderRadius: 6 }} />
          <div className="vs-skeleton" style={{ width: 100, height: 12, borderRadius: 6, marginTop: 10 }} />
        </div>
      </div>
    </div>
    {[0, 1].map((i) => (
      <div className="set-section" key={i}>
        <div className="vs-skeleton" style={{ width: 200, height: 16, borderRadius: 6, marginBottom: 18 }} />
        <div className="vs-skeleton" style={{ width: "100%", height: 46, borderRadius: 8, marginBottom: 12 }} />
        <div className="vs-skeleton" style={{ width: "100%", height: 46, borderRadius: 8 }} />
      </div>
    ))}
  </div>
);

const SettingsPage = () => {
  usePageTitle('Settings');

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null); // { text, type: 'success' | 'error' }
  const navigate = useNavigate();

  // Form States
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [fullname, setFullname] = useState("");
  const [email, setEmail] = useState("");

  // Per-action loading states
  const [savingDetails, setSavingDetails] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch("/api/v1/user/current-user", {
        method: "GET",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.data);
        setFullname(data.data.fullname || "");
        setEmail(data.data.email || "");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  const showMessage = (text, isError = false) => {
    setMessage({ text, type: isError ? "error" : "success" });
    setTimeout(() => setMessage(null), 4000);
  };

  // Change Password
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!oldPassword || !newPassword) return showMessage("Both fields required", true);

    setChangingPassword(true);
    try {
      const res = await fetch("/api/v1/user/change-password", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      const data = await res.json();
      if (data.success) {
        showMessage("Password changed successfully!");
        setOldPassword("");
        setNewPassword("");
      } else {
        showMessage(data.message || "Failed to change password", true);
      }
    } catch (err) {
      showMessage("Error changing password", true);
    } finally {
      setChangingPassword(false);
    }
  };

  // Update Account Details
  const handleUpdateDetails = async (e) => {
    e.preventDefault();
    if (!fullname && !email) return;

    setSavingDetails(true);
    try {
      const res = await fetch("/api/v1/user/update-account-details", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullname, email }),
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.data);
        showMessage("Account updated successfully!");
      } else {
        showMessage(data.message || "Update failed", true);
      }
    } catch (err) {
      showMessage("Update failed", true);
    } finally {
      setSavingDetails(false);
    }
  };

  // Update Avatar
  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("avatar", file);

    setUploadingAvatar(true);
    try {
      const res = await fetch("/api/v1/user/update-avtar", {
        method: "PATCH",
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.data);
        showMessage("Avatar updated!");
      } else {
        showMessage(data.message || "Avatar upload failed", true);
      }
    } catch (err) {
      showMessage("Avatar upload failed", true);
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  // Update Cover Image
  const handleCoverChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("coverImage", file);

    setUploadingCover(true);
    try {
      const res = await fetch("/api/v1/user/update-cover-image", {
        method: "PATCH",
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.data);
        showMessage("Cover image updated!");
      } else {
        showMessage(data.message || "Cover upload failed", true);
      }
    } catch (err) {
      showMessage("Cover upload failed", true);
    } finally {
      setUploadingCover(false);
      e.target.value = "";
    }
  };

  // Logout
  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const res = await fetch("/api/v1/user/logout", {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        Cookies.remove("userId");
        showMessage("Logged out successfully");
        setTimeout(() => navigate("/login"), 800);
      } else {
        showMessage("Logout failed", true);
        setLoggingOut(false);
      }
    } catch (err) {
      showMessage("Logout failed", true);
      setLoggingOut(false);
    }
  };

  if (loading) return <SettingsSkeleton />;

  return (
    <div className="set-container">
      {/* Message Toast */}
      {message && (
        <div className={`set-toast set-toast--${message.type}`}>{message.text}</div>
      )}

      <div className="set-header">
        <h1>Account Settings</h1>
      </div>

      {/* Profile Preview */}
      <div className="set-profile-card">
        <div className="set-cover-wrapper">
          <img
            src={user?.coverImage || "/default-cover.jpg"}
            alt="Cover"
            className="set-cover"
          />
          <label className="set-cover-upload">
            {uploadingCover ? <span className="set-spinner" /> : <IconUpload size={15} />}
            <span>{uploadingCover ? "Uploading..." : "Change Cover"}</span>
            <input type="file" accept="image/*" onChange={handleCoverChange} disabled={uploadingCover} />
          </label>
        </div>

        <div className="set-profile-header-row">
          <div className="set-avatar-wrapper">
            <img src={user?.avatar || "/default-avatar.jpg"} alt="Avatar" className="set-avatar" />
            <label className="set-avatar-upload">
              {uploadingAvatar ? <span className="set-spinner" /> : <IconUpload size={16} />}
              <input type="file" accept="image/*" onChange={handleAvatarChange} disabled={uploadingAvatar} />
            </label>
          </div>
          <div className="set-profile-identity">
            <h2 className="set-username">{user?.username}</h2>
            <p className="set-handle">@{user?.username}</p>
          </div>
        </div>
      </div>

      {/* Update Details */}
      <div className="set-section">
        <h3>Account Details</h3>
        <form onSubmit={handleUpdateDetails} className="set-form">
          <input
            type="text"
            placeholder="Full Name"
            value={fullname}
            onChange={(e) => setFullname(e.target.value)}
          />
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit" className="set-btn-primary" disabled={savingDetails}>
            {savingDetails && <span className="set-spinner" />}
            {savingDetails ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>

      {/* Change Password */}
      <div className="set-section">
        <h3>Change Password</h3>
        <form onSubmit={handleChangePassword} className="set-form">
          <input
            type="password"
            placeholder="Old Password"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="New Password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <button type="submit" className="set-btn-primary" disabled={changingPassword}>
            {changingPassword && <span className="set-spinner" />}
            {changingPassword ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>

      {/* Logout */}
      <div className="set-section set-section--danger">
        <h3>Danger Zone</h3>
        <p className="set-danger-hint">Sign out of VidSphere on this device.</p>
        <button onClick={handleLogout} className="set-logout-btn" disabled={loggingOut}>
          {loggingOut ? <span className="set-spinner" /> : <IconLogOut size={16} />}
          <span>{loggingOut ? "Signing out..." : "Logout"}</span>
        </button>
      </div>
    </div>
  );
};

export default SettingsPage;
