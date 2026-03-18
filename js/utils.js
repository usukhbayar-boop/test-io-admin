// =============================================================================
// Utility helpers shared across pages
// =============================================================================

// Show a toast notification
function showToast(message, type = "success") {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add("toast--visible"));
  setTimeout(() => {
    toast.classList.remove("toast--visible");
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Confirmation dialog — returns a Promise<boolean>
function confirmAction(message) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
      <div class="modal confirm-modal">
        <p>${escapeHtml(message)}</p>
        <div class="modal-actions">
          <button class="btn btn--secondary" data-action="cancel">Цуцлах</button>
          <button class="btn btn--danger" data-action="confirm">Устгах</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add("modal-overlay--visible"));

    overlay.addEventListener("click", (e) => {
      const action = e.target.dataset.action;
      if (action === "confirm") {
        closeOverlay(overlay);
        resolve(true);
      } else if (action === "cancel" || e.target === overlay) {
        closeOverlay(overlay);
        resolve(false);
      }
    });
  });
}

function closeOverlay(overlay) {
  overlay.classList.remove("modal-overlay--visible");
  setTimeout(() => overlay.remove(), 200);
}

// Show / hide a loading spinner inside a container
function showLoading(container) {
  container.innerHTML = '<div class="loading-spinner"></div>';
}

function hideLoading(container) {
  const spinner = container.querySelector(".loading-spinner");
  if (spinner) spinner.remove();
}

// Escape HTML to prevent XSS
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// Read URL query params
function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

// Require auth — redirect if no token
function requireAuth() {
  if (!localStorage.getItem("admin_token")) {
    window.location.href = "index.html";
  }
}

// Logout
function logout() {
  localStorage.removeItem("admin_token");
  window.location.href = "index.html";
}

// Preview file before upload — returns an HTML string
function filePreview(file) {
  // Revoke previous object URLs in the same preview area to prevent memory leaks
  const url = URL.createObjectURL(file);
  const type = file.type;

  // onload/onloadeddata revokes the object URL after the browser has loaded it
  if (type.startsWith("image/")) {
    return `<img src="${url}" class="preview-media" alt="preview" onload="URL.revokeObjectURL(this.src)">`;
  }
  if (type.startsWith("audio/")) {
    return `<audio src="${url}" controls class="preview-media" onloadeddata="URL.revokeObjectURL(this.src)"></audio>`;
  }
  if (type.startsWith("video/")) {
    return `<video src="${url}" controls class="preview-media" onloadeddata="URL.revokeObjectURL(this.src)"></video>`;
  }
  URL.revokeObjectURL(url);
  return `<span class="preview-file">${escapeHtml(file.name)}</span>`;
}

// Preview from existing URL
function mediaPreview(url, mediaType) {
  if (!url) return "";
  const safeUrl = escapeHtml(url);
  if (mediaType === "image") {
    return `<img src="${safeUrl}" class="preview-media" alt="preview">`;
  }
  if (mediaType === "audio") {
    return `<audio src="${safeUrl}" controls class="preview-media"></audio>`;
  }
  if (mediaType === "video") {
    return `<video src="${safeUrl}" controls class="preview-media"></video>`;
  }
  return "";
}
