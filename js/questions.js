// =============================================================================
// Question management — list, create, edit, delete for a given course
// =============================================================================

document.addEventListener("DOMContentLoaded", () => {
  requireAuth();

  const courseId = getQueryParam("courseId");
  if (!courseId || !/^[\w-]+$/.test(courseId)) {
    window.location.href = "course.html";
    return;
  }

  const container = document.getElementById("question-list-container");
  const addBtn = document.getElementById("add-question-btn");
  const courseTitle = document.getElementById("course-title");

  courseTitle.textContent = `Асуултууд — Хичээл #${courseId}`;
  addBtn.addEventListener("click", () => openQuestionModal());

  loadQuestions();

  // ---- Load questions ------------------------------------------------------
  async function loadQuestions() {
    showLoading(container);
    try {
      const res = await apiFetch(API.questionsList, {}, { courseId });
      if (!res.ok) throw new Error("Асуултуудыг ачаалахад алдаа гарлаа");
      const questions = await res.json();
      console.log(questions.data);
      renderQuestions(questions.data);
    } catch (err) {
      container.innerHTML = `<p class="error-text">${escapeHtml(err.message)}</p>`;
    }
  }

  function renderQuestions(questions) {
    if (!questions.length) {
      container.innerHTML = '<p class="empty-text">Одоогоор асуулт байхгүй байна. "Асуулт нэмэх" дарж шинээр үүсгэнэ үү.</p>';
      return;
    }

    container.innerHTML = questions
      .map(
        (q, i) => `
      <div class="card question-card" data-id="${q.id}">
        <div class="card-header">
          <strong>Q${i + 1}.</strong>
          <span class="card-actions">
            <button class="btn btn--sm btn--secondary edit-q-btn" data-idx="${i}">Засах</button>
            <button class="btn btn--sm btn--danger delete-q-btn" data-id="${q.id}">Устгах</button>
          </span>
        </div>
        <div class="card-body">
          ${(q.text || q.text_content || q["text-content"]) ? `<p>${escapeHtml(q.text || q.text_content || q["text-content"])}</p>` : ""}
          ${q.image ? `<img src="${escapeHtml(q.image)}" class="preview-media" alt="">` : ""}
          ${q.audio ? `<audio src="${escapeHtml(q.audio)}" controls class="preview-media"></audio>` : ""}
          ${q.video ? `<video src="${escapeHtml(q.video)}" controls class="preview-media"></video>` : ""}
          <div class="answers-list">
            ${(q.answers || [])
              .map(
                (a, ai) =>
                  `<span class="answer-chip ${a.isCorrect ? "answer-chip--correct" : ""}">${escapeHtml(a.text || `Хариулт ${ai + 1}`)}</span>`
              )
              .join("")}
          </div>
        </div>
      </div>`
      )
      .join("");

    // Bind edit/delete
    container.querySelectorAll(".edit-q-btn").forEach((btn) => {
      btn.addEventListener("click", () => openQuestionModal(questions[btn.dataset.idx]));
    });
    container.querySelectorAll(".delete-q-btn").forEach((btn) => {
      btn.addEventListener("click", () => deleteQuestion(btn.dataset.id));
    });
  }

  // ---- Create / Edit modal -------------------------------------------------
  function openQuestionModal(question = null) {
    const isEdit = !!question;

    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
      <div class="modal modal--wide">
        <h2>${isEdit ? "Асуулт засах" : "Шинэ асуулт"}</h2>
        <form id="question-form" class="form">

          <!-- Content types -->
          <label class="form-label">
            Асуултын текст
            <textarea name="text" class="form-input" rows="3">${isEdit ? escapeHtml(question.text || question.textContent || question["text-content"] || "") : ""}</textarea>
          </label>

          <label class="form-label">
            Зураг <input type="file" name="image" accept="image/*" class="form-input">
          </label>
          <div class="preview-area" id="prev-image">
            ${isEdit && question.image ? mediaPreview(question.image, "image") : ""}
          </div>

          <label class="form-label">
            Аудио <input type="file" name="audio" accept="audio/*" class="form-input">
          </label>
          <div class="preview-area" id="prev-audio">
            ${isEdit && question.audio ? mediaPreview(question.audio, "audio") : ""}
          </div>

          <label class="form-label">
            Видео <input type="file" name="video" accept="video/*" class="form-input">
          </label>
          <div class="preview-area" id="prev-video">
            ${isEdit && question.video ? mediaPreview(question.video, "video") : ""}
          </div>

          <!-- Answers -->
          <fieldset class="answer-fieldset">
            <legend>Хариултууд <small>(эхний хариулт = зөв хариулт)</small></legend>
            <div id="answers-container"></div>
            <button type="button" class="btn btn--sm btn--outline" id="add-answer-btn">+ Хариулт нэмэх</button>
          </fieldset>

          <div class="modal-actions">
            <button type="button" class="btn btn--secondary modal-cancel">Цуцлах</button>
            <button type="submit" class="btn">${isEdit ? "Шинэчлэх" : "Үүсгэх"}</button>
          </div>
        </form>
      </div>`;

    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add("modal-overlay--visible"));

    const form = overlay.querySelector("#question-form");
    const answersContainer = overlay.querySelector("#answers-container");
    const addAnswerBtn = overlay.querySelector("#add-answer-btn");
    let answerCount = 0;

    // Live file previews
    ["image", "audio", "video"].forEach((type) => {
      const input = form.querySelector(`input[name="${type}"]`);
      const preview = overlay.querySelector(`#prev-${type}`);
      input.addEventListener("change", () => {
        if (input.files[0]) preview.innerHTML = filePreview(input.files[0]);
      });
    });

    // Seed answers
    if (isEdit && question.answers) {
      question.answers.forEach((a) => addAnswerRow(a.text));
    } else {
      // Start with 2 answer rows
      addAnswerRow("");
      addAnswerRow("");
    }

    addAnswerBtn.addEventListener("click", () => {
      if (answerCount >= 6) {
        showToast("Хамгийн ихдээ 6 хариулт оруулах боломжтой", "error");
        return;
      }
      addAnswerRow("");
    });

    function addAnswerRow(value) {
      answerCount++;
      const idx = answerCount;
      const row = document.createElement("div");
      row.className = "answer-row";
      row.innerHTML = `
        <span class="answer-badge ${idx === 1 ? "answer-badge--correct" : ""}">${idx === 1 ? "Зөв" : "Буруу"}</span>
        <input type="text" class="form-input answer-input" placeholder="Хариулт ${idx}" value="${escapeHtml(value)}" required>
        ${idx > 2 ? '<button type="button" class="btn btn--sm btn--danger remove-answer-btn">✕</button>' : ""}`;

      if (idx > 2) {
        row.querySelector(".remove-answer-btn").addEventListener("click", () => {
          row.remove();
          answerCount--;
          renumberAnswers();
        });
      }
      answersContainer.appendChild(row);
    }

    function renumberAnswers() {
      answersContainer.querySelectorAll(".answer-row").forEach((row, i) => {
        const badge = row.querySelector(".answer-badge");
        badge.textContent = i === 0 ? "Зөв" : "Буруу";
        badge.className = `answer-badge ${i === 0 ? "answer-badge--correct" : ""}`;
        const input = row.querySelector(".answer-input");
        if (input) input.placeholder = `Хариулт ${i + 1}`;
      });
    }

    // Cancel
    overlay.querySelector(".modal-cancel").addEventListener("click", () => closeOverlay(overlay));
    overlay.addEventListener("click", (e) => { if (e.target === overlay) closeOverlay(overlay); });

    // Submit
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;

      const formData = new FormData();
      formData.append("text_content", form.text.value.trim());

      ["image", "audio", "video"].forEach((type) => {
        const file = form.querySelector(`input[name="${type}"]`).files[0];
        if (file) formData.append(type, file);
      });

      // Collect answers — first is correct
      const answerInputs = answersContainer.querySelectorAll(".answer-input");
      const answers = Array.from(answerInputs).map((inp, i) => ({
        text: inp.value.trim(),
        isCorrect: i === 0,
      }));
      formData.append("answers", JSON.stringify(answers));

      try {
        // Create: POST /api/questions/course/:courseId
        // Update: PUT  /api/questions/:id
        const endpoint = isEdit ? API.question : API.questionsList;
        const params = isEdit
          ? { id: question.id }
          : { courseId };

        const res = await apiFetch(endpoint, {
          method: isEdit ? "PUT" : "POST",
          body: formData,
        }, params);

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.message || "Үйлдэл амжилтгүй боллоо");
        }

        showToast(isEdit ? "Асуулт шинэчлэгдлээ" : "Асуулт үүсгэгдлээ");
        closeOverlay(overlay);
        loadQuestions();
      } catch (err) {
        showToast(err.message, "error");
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  // ---- Delete question -----------------------------------------------------
  async function deleteQuestion(id) {
    const confirmed = await confirmAction("Энэ асуултыг устгахдаа итгэлтэй байна уу?");
    if (!confirmed) return;

    try {
      const res = await apiFetch(API.question, { method: "DELETE" }, { id });
      if (!res.ok) throw new Error("Устгахад алдаа гарлаа");
      showToast("Асуулт устгагдлаа");
      loadQuestions();
    } catch (err) {
      showToast(err.message, "error");
    }
  }
});
