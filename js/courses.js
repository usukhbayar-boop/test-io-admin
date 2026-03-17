// =============================================================================
// Course management — list, create, edit, delete
// =============================================================================

document.addEventListener("DOMContentLoaded", () => {
  requireAuth();

  const tableBody = document.getElementById("course-table-body");
  const container = document.getElementById("course-list-container");
  const addBtn = document.getElementById("add-course-btn");

  loadCourses();

  addBtn.addEventListener("click", () => openCourseModal());

  // ---- Load courses --------------------------------------------------------
  async function loadCourses() {
    showLoading(container);
    try {
      const res = await apiFetch(API.courses);
      if (!res.ok) throw new Error("Хичээлүүдийг ачаалахад алдаа гарлаа");
      const courses = await res.json();
      renderCourses(courses.data);
    } catch (err) {
      container.innerHTML = `<p class="error-text">${escapeHtml(err.message)}</p>`;
    }
  }

  function renderCourses(courses) {
    if (!courses.length) {
      container.innerHTML = '<p class="empty-text">Одоогоор хичээл байхгүй байна. "Хичээл нэмэх" дарж шинээр үүсгэнэ үү.</p>';
      return;
    }

    container.innerHTML = `
      <table class="table">
        <thead>
          <tr>
            <th>Зураг</th>
            <th>Хичээлийн нэр</th>
            <th>Үйлдлүүд</th>
          </tr>
        </thead>
        <tbody id="course-table-body"></tbody>
      </table>`;

    const tbody = document.getElementById("course-table-body");
    tbody.innerHTML = courses
      .map(
        (c) => `
      <tr data-id="${c.id}">
        <td><img src="${c.image_url ? BASE_URL + escapeHtml(c.image_url) : ""}" alt="" class="table-thumb"></td>
        <td>${escapeHtml(c.name)}</td>
        <td class="table-actions">
          <a href="questions.html?courseId=${c.id}" class="btn btn--sm">Асуултууд</a>
          <a href="exam-results.html?courseId=${c.id}&name=${encodeURIComponent(c.name)}" class="btn btn--sm btn--outline">Шалгалтын дүн</a>
          <button class="btn btn--sm btn--secondary edit-course-btn" data-id="${c.id}">Засах</button>
          <button class="btn btn--sm btn--danger delete-course-btn" data-id="${c.id}">Устгах</button>
        </td>
      </tr>`
      )
      .join("");

    // Bind edit/delete
    tbody.querySelectorAll(".edit-course-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const course = courses.find((c) => String(c.id) === btn.dataset.id);
        if (course) openCourseModal(course);
      });
    });

    tbody.querySelectorAll(".delete-course-btn").forEach((btn) => {
      btn.addEventListener("click", () => deleteCourse(btn.dataset.id));
    });
  }

  // ---- Create / Edit modal -------------------------------------------------
  function openCourseModal(course = null) {
    const isEdit = !!course;
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
      <div class="modal">
        <h2>${isEdit ? "Хичээл засах" : "Шинэ хичээл"}</h2>
        <form id="course-form" class="form">
          <label class="form-label">
            Хичээлийн нэр
            <input type="text" name="name" class="form-input" value="${isEdit ? escapeHtml(course.name) : ""}" required>
          </label>
          <label class="form-label">
            Хичээлийн зураг
            <input type="file" name="image" accept="image/*" class="form-input">
          </label>
          <div id="course-image-preview" class="preview-area">
            ${isEdit && course.image_url ? `<img src="${BASE_URL + escapeHtml(course.image_url)}" class="preview-media" alt="current">` : ""}
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn--secondary modal-cancel">Цуцлах</button>
            <button type="submit" class="btn">${isEdit ? "Шинэчлэх" : "Үүсгэх"}</button>
          </div>
        </form>
      </div>`;

    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add("modal-overlay--visible"));

    const form = overlay.querySelector("#course-form");
    const previewArea = overlay.querySelector("#course-image-preview");
    const fileInput = form.querySelector('input[name="image"]');

    fileInput.addEventListener("change", () => {
      if (fileInput.files[0]) {
        previewArea.innerHTML = filePreview(fileInput.files[0]);
      }
    });

    overlay.querySelector(".modal-cancel").addEventListener("click", () => closeOverlay(overlay));
    overlay.addEventListener("click", (e) => { if (e.target === overlay) closeOverlay(overlay); });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;

      const formData = new FormData();
      formData.append("name", form.name.value.trim());
      if (fileInput.files[0]) formData.append("image", fileInput.files[0]);

      try {
        const endpoint = isEdit ? API.course : API.courses;
        const params = isEdit ? { id: course.id } : {};
        const res = await apiFetch(endpoint, {
          method: isEdit ? "PUT" : "POST",
          body: formData,
        }, params);

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.message || "Үйлдэл амжилтгүй боллоо");
        }
        showToast(isEdit ? "Хичээл шинэчлэгдлээ" : "Хичээл үүсгэгдлээ");
        closeOverlay(overlay);
        loadCourses();
      } catch (err) {
        showToast(err.message, "error");
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  // ---- Delete course -------------------------------------------------------
  async function deleteCourse(id) {
    const confirmed = await confirmAction("Энэ хичээлийг устгахдаа итгэлтэй байна уу?");
    if (!confirmed) return;

    try {
      const res = await apiFetch(API.course, {
        method: "DELETE",
        body: JSON.stringify({ confirm: true }),
      }, { id });
      if (!res.ok) throw new Error("Устгахад алдаа гарлаа");
      showToast("Хичээл устгагдлаа");
      loadCourses();
    } catch (err) {
      showToast(err.message, "error");
    }
  }
});
