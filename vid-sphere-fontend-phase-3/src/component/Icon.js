import React from "react";

const Base = ({ size = 20, children, ...rest }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...rest}
  >
    {children}
  </svg>
);

export const IconSearch = (props) => (
  <Base {...props}>
    <circle cx="11" cy="11" r="7" />
    <path d="m21 21-4.3-4.3" />
  </Base>
);

export const IconLogOut = (props) => (
  <Base {...props}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="m16 17 5-5-5-5" />
    <path d="M21 12H9" />
  </Base>
);

export const IconPlay = (props) => (
  <Base {...props} fill="currentColor" stroke="none">
    <path d="M6 4.2c0-.9 1-1.5 1.8-1l12 7.8a1.2 1.2 0 0 1 0 2l-12 7.8c-.8.5-1.8-.1-1.8-1V4.2Z" />
  </Base>
);

export const IconHome = (props) => (
  <Base {...props}>
    <path d="M3 11.5 12 4l9 7.5" />
    <path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9" />
  </Base>
);

export const IconHeart = (props) => (
  <Base {...props}>
    <path d="M12 20.5s-7-4.6-9.4-8.9C1.1 8.4 2.6 5 6 4.5c2-.3 3.7.7 4.5 2.3.8-1.6 2.5-2.6 4.5-2.3 3.4.5 4.9 3.9 3.4 7.1C19 15.9 12 20.5 12 20.5Z" />
  </Base>
);

export const IconHistory = (props) => (
  <Base {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3.2 2" />
  </Base>
);

export const IconFolder = (props) => (
  <Base {...props}>
    <path d="M3 7a1 1 0 0 1 1-1h4.6l1.8 2H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7Z" />
  </Base>
);

export const IconComment = (props) => (
  <Base {...props}>
    <path d="M21 14.8a2 2 0 0 1-2 2H8.5L4 20.5V5.2a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v9.6Z" />
  </Base>
);

export const IconUsers = (props) => (
  <Base {...props}>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M2.7 20a6.3 6.3 0 0 1 12.6 0" />
    <circle cx="17.3" cy="9" r="2.6" />
    <path d="M15.6 13.2a5.4 5.4 0 0 1 5.7 5.2" />
  </Base>
);

export const IconSettings = (props) => (
  <Base {...props}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 13.4a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.9 2.9l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V19a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.9-2.9l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H4a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.9-2.9l.1.1a1.7 1.7 0 0 0 1.9.3H10a1.7 1.7 0 0 0 1-1.5V4a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.9 2.9l-.1.1a1.7 1.7 0 0 0-.3 1.9V10a1.7 1.7 0 0 0 1.5 1H20a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
  </Base>
);

export const IconMenu = (props) => (
  <Base {...props}>
    <path d="M3 6h18" />
    <path d="M3 12h18" />
    <path d="M3 18h18" />
  </Base>
);

export const IconClose = (props) => (
  <Base {...props}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </Base>
);

export const IconUpload = (props) => (
  <Base {...props}>
    <path d="M12 15.5V4" />
    <path d="m7 8.5 5-4.5 5 4.5" />
    <path d="M4.5 15.5v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3" />
  </Base>
);

export const IconPlaylist = (props) => (
  <Base {...props}>
    <path d="M4 6.5h12" />
    <path d="M4 12h12" />
    <path d="M4 17.5h7" />
    <path d="m16.5 14 4 2.5-4 2.5v-5Z" />
  </Base>
);

export const IconCheck = (props) => (
  <Base {...props}>
    <path d="m5 12.5 4.5 4.5L19 7" />
  </Base>
);

export const IconEdit = (props) => (
  <Base {...props}>
    <path d="M12.5 5.5 18 11l-9.5 9.5H3v-5.5Z" />
    <path d="m11 7 5.5 5.5" />
  </Base>
);

export const IconTrash = (props) => (
  <Base {...props}>
    <path d="M4.5 6.5h15" />
    <path d="M8 6.5V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1.5" />
    <path d="M6.5 6.5 7.3 19a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9l.8-12.5" />
    <path d="M10.2 10.5v6" />
    <path d="M13.8 10.5v6" />
  </Base>
);

export const IconHeartFilled = (props) => (
  <Base {...props} fill="currentColor" stroke="none">
    <path d="M12 20.5s-7-4.6-9.4-8.9C1.1 8.4 2.6 5 6 4.5c2-.3 3.7.7 4.5 2.3.8-1.6 2.5-2.6 4.5-2.3 3.4.5 4.9 3.9 3.4 7.1C19 15.9 12 20.5 12 20.5Z" />
  </Base>
);

export const IconDownload = (props) => (
  <Base {...props}>
    <path d="M12 3.5v11" />
    <path d="m7.5 10 4.5 4.5L16.5 10" />
    <path d="M4.5 16.5v2a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2" />
  </Base>
);

export const IconShare = (props) => (
  <Base {...props}>
    <circle cx="18" cy="5.5" r="2.5" />
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="18.5" r="2.5" />
    <path d="m8.3 10.7 7.4-3.9" />
    <path d="m8.3 13.3 7.4 3.9" />
  </Base>
);

export const IconBookmark = (props) => (
  <Base {...props}>
    <path d="M6 4.5h12a1 1 0 0 1 1 1V20l-7-4.2-7 4.2V5.5a1 1 0 0 1 1-1Z" />
  </Base>
);
