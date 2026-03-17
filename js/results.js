// =============================================================================
// Exam results — paginated table for a given course
// =============================================================================

document.addEventListener("DOMContentLoaded", () => {
  requireAuth();

  const courseId = getQueryParam("courseId");
  const courseName = getQueryParam("name") || `Хичээл #${courseId}`;
  if (!courseId || !/^[\w-]+$/.test(courseId)) {
    window.location.href = "course.html";
    return;
  }

  const container = document.getElementById("results-container");
  const pageInfo = document.getElementById("page-info");
  const prevBtn = document.getElementById("prev-btn");
  const nextBtn = document.getElementById("next-btn");
  const titleEl = document.getElementById("results-title");

  titleEl.textContent = `Шалгалтын дүнгүүд — ${courseName}`;

  let currentPage = 1;
  const perPage = 20;

  prevBtn.addEventListener("click", () => {
    if (currentPage > 1) { currentPage--; loadResults(); }
  });
  nextBtn.addEventListener("click", () => {
    if (!nextBtn.disabled) { currentPage++; loadResults(); }
  });

  loadResults();

  async function loadResults() {
    showLoading(container);
    prevBtn.disabled = true;
    nextBtn.disabled = true;

    try {
      const res = await apiFetch(API.results + `?page=${currentPage}&limit=${perPage}`, {}, { courseId });
      if (!res.ok) throw new Error("Дүнгүүдийг ачаалахад алдаа гарлаа");

      const data = await res.json();
      const results = data.data || [];
      const totalPages = data.pagination?.totalPages || 1;

      renderResults(results, totalPages);
    } catch (err) {
      container.innerHTML = `<p class="error-text">${escapeHtml(err.message)}</p>`;
    }
  }

  function formatDuration(seconds) {
    if (!seconds && seconds !== 0) return "—";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m} мин ${s} сек` : `${s} сек`;
  }

  function renderResults(results, totalPages) {
    if (!results.length && currentPage === 1) {
      container.innerHTML = '<p class="empty-text">Одоогоор шалгалтын дүн байхгүй байна.</p>';
      pageInfo.textContent = "";
      prevBtn.disabled = true;
      nextBtn.disabled = true;
      return;
    }

    container.innerHTML = `
      <table class="table">
        <thead>
          <tr>
            <th>Хэрэглэгч</th>
            <th>Зөв</th>
            <th>Буруу</th>
            <th>Оноо</th>
            <th>Хугацаа</th>
          </tr>
        </thead>
        <tbody>
          ${results
            .map(
              (r) => `
            <tr>
              <td>${escapeHtml(r.user_name || r.user_id || "—")}</td>
              <td class="text-success">${r.correct_count ?? 0}</td>
              <td class="text-danger">${r.wrong_count ?? 0}</td>
              <td><strong>${r.score ?? "—"}</strong></td>
              <td>${formatDuration(r.exam_duration)}</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>`;

    pageInfo.textContent = `${currentPage} / ${totalPages} хуудас`;
    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = currentPage >= totalPages;
  }
});
