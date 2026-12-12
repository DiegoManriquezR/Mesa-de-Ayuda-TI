const $ = (selector) => document.querySelector(selector);
const body = $("#ticketsBody");
const message = $("#message");
const ticketDialog = $("#ticketDialog");
const detailDialog = $("#detailDialog");
let currentTickets = [];

async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: {"Content-Type": "application/json", ...(options.headers || {})},
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Ocurrió un error.");
  return data;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[char]));
}
function className(value) { return value.replaceAll(" ", "-"); }
function pill(value, prefix) {
  return `<span class="pill ${prefix}-${className(value)}">${escapeHtml(value)}</span>`;
}
function dateText(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("es-CL", {dateStyle:"short", timeStyle:"short"});
}

async function loadStats() {
  const stats = await api("/api/stats");
  for (const key of ["total","open","progress","resolved","critical"]) {
    $("#" + key).textContent = stats[key];
  }
}
async function loadTickets() {
  const params = new URLSearchParams();
  if ($("#search").value.trim()) params.set("q", $("#search").value.trim());
  if ($("#statusFilter").value) params.set("status", $("#statusFilter").value);
  if ($("#priorityFilter").value) params.set("priority", $("#priorityFilter").value);
  currentTickets = await api("/api/tickets?" + params.toString());
  renderTickets();
}
function renderTickets() {
  if (!currentTickets.length) {
    body.innerHTML = `<tr><td colspan="8" class="empty">No hay tickets que coincidan con la búsqueda.</td></tr>`;
    return;
  }
  body.innerHTML = currentTickets.map(t => `
    <tr>
      <td class="ticket-id">#${t.id}</td>
      <td><span class="ticket-title">${escapeHtml(t.title)}</span></td>
      <td>${escapeHtml(t.requester)}</td>
      <td>${escapeHtml(t.category)}</td>
      <td>${pill(t.priority, "p")}</td>
      <td>${pill(t.status, "s")}</td>
      <td>${escapeHtml(t.assignee || "Sin asignar")}</td>
      <td><button class="small-btn" data-detail="${t.id}">Ver / editar</button></td>
    </tr>`).join("");
}
async function refresh() {
  message.textContent = "";
  try { await Promise.all([loadStats(), loadTickets()]); }
  catch (error) { message.textContent = error.message; }
}
async function openDetail(id) {
  try {
    const t = await api(`/api/tickets/${id}`);
    $("#detailTitle").textContent = `Ticket #${t.id}`;
    $("#detailContent").innerHTML = `
      <div class="detail-grid">
        <div class="detail-item"><span>Solicitante</span><strong>${escapeHtml(t.requester)}</strong></div>
        <div class="detail-item"><span>Categoría</span><strong>${escapeHtml(t.category)}</strong></div>
        <div class="detail-item"><span>Creado</span><strong>${dateText(t.created_at)}</strong></div>
        <div class="detail-item"><span>Actualizado</span><strong>${dateText(t.updated_at)}</strong></div>
      </div>
      <p class="detail-description">${escapeHtml(t.description)}</p>
      <div class="detail-edit">
        <label>Estado<select id="editStatus">${["Abierto","En progreso","En espera","Resuelto","Cerrado"].map(x=>`<option ${t.status===x?"selected":""}>${x}</option>`).join("")}</select></label>
        <label>Prioridad<select id="editPriority">${["Baja","Media","Alta","Crítica"].map(x=>`<option ${t.priority===x?"selected":""}>${x}</option>`).join("")}</select></label>
        <label style="grid-column:1/-1">Técnico asignado<input id="editAssignee" maxlength="100" value="${escapeHtml(t.assignee)}" placeholder="Nombre del técnico"></label>
      </div>
      <div class="dialog-actions"><button class="primary" id="saveTicket">Guardar cambios</button></div>`;
    $("#saveTicket").addEventListener("click", async () => {
      try {
        await api(`/api/tickets/${id}`, {method:"PATCH", body:JSON.stringify({
          status:$("#editStatus").value,
          priority:$("#editPriority").value,
          assignee:$("#editAssignee").value
        })});
        detailDialog.close();
        await refresh();
        message.textContent = `Ticket #${id} actualizado correctamente.`;
        message.style.color = "#187443";
      } catch (error) { message.textContent = error.message; }
    });
    detailDialog.showModal();
  } catch (error) { message.textContent = error.message; }
}

$("#openModal").addEventListener("click", () => ticketDialog.showModal());
$("#closeModal").addEventListener("click", () => ticketDialog.close());
$("#cancelModal").addEventListener("click", () => ticketDialog.close());
$("#closeDetail").addEventListener("click", () => detailDialog.close());
$("#dismissDetail").addEventListener("click", () => detailDialog.close());

$("#ticketForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const payload = Object.fromEntries(form.entries());
  try {
    const created = await api("/api/tickets", {method:"POST", body:JSON.stringify(payload)});
    event.currentTarget.reset();
    ticketDialog.close();
    await refresh();
    message.style.color = "#187443";
    message.textContent = `Ticket #${created.id} creado correctamente.`;
  } catch (error) {
    message.style.color = "#b42318";
    message.textContent = error.message;
  }
});

body.addEventListener("click", (event) => {
  const button = event.target.closest("[data-detail]");
  if (button) openDetail(button.dataset.detail);
});
let searchTimer;
$("#search").addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadTickets, 250);
});
$("#statusFilter").addEventListener("change", loadTickets);
$("#priorityFilter").addEventListener("change", loadTickets);

refresh();
