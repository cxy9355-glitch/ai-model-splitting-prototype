const state = {
  source: "image",
  stage: "preview",
  modal: null,
  grade: "middle",
  prompt: "",
  explode: 80,
  toast: ""
};

const app = document.getElementById("app");
const modalRoot = document.getElementById("modalRoot");

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function modelHtml(exploded = false, mini = false) {
  const explodeValue = mini ? 0.72 : state.explode / 100;
  return `
    <div class="model ${exploded ? "exploded" : "whole"} ${mini ? "mini" : ""}" style="--explode:${explodeValue}">
      <div class="part p-tail"></div>
      <div class="part p-body"></div>
      <div class="part p-head"></div>
      <div class="part p-ear1"></div>
      <div class="part p-ear2"></div>
      <div class="part p-leg1"></div>
      <div class="part p-leg2"></div>
      <div class="part p-leg3"></div>
      <div class="p-face-dot"></div>
    </div>
  `;
}

function renderSidebar() {
  return `
    <aside class="sidebar">
      <div class="back-wrap">
        <button class="back-arrow" data-action="return-default">←</button>
        <div class="title-block">
          <span class="title-main">模型生成</span>
          <span class="title-mini">DUDUGX</span>
        </div>
      </div>
      <div class="nav-tabs">
        <button class="nav-tab">文字转模型</button>
        <button class="nav-tab active">图片转模型</button>
      </div>
    </aside>
  `;
}

function renderReference() {
  return `
    <section class="reference-card card">
      <h3 class="card-title">参考图</h3>
      <div class="ref-image" aria-label="上传参考图"></div>
      <div class="usage-card">
        <span class="usage-label">占用值</span>
        <span class="usage-value">▰（计算中）</span>
      </div>
    </section>
  `;
}

function renderPreview() {
  if (state.stage === "loading") {
    return `
      <section class="preview-frame loading">
        <div class="status-loader">
          <div class="spinner-face"></div>
          <div class="loading-title">模型拆分中</div>
          <div class="loading-sub">预计需要3~5分钟</div>
        </div>
      </section>
    `;
  }

  const exploded = state.stage === "split-result";
  return `
    <section class="preview-frame">
      <div class="preview-label">${exploded ? "拆分结果预览" : "模型预览"}</div>
      ${exploded ? `
        <div class="explode-control">
          <span>爆炸视图</span>
          <input id="explodeRange" type="range" min="0" max="100" value="${state.explode}">
          <b>${state.explode}%</b>
        </div>
      ` : ""}
      <div class="preview-stage">
        <div class="soft-grid"></div>
        ${modelHtml(exploded)}
      </div>
    </section>
  `;
}

function renderActions() {
  if (state.stage === "loading") {
    return `<div class="action-bar"><span class="hint-line">正在根据拆分粒度与补充部件进行拆分...</span></div>`;
  }

  if (state.stage === "split-result") {
    return `
      <div class="action-bar">
        <button class="btn secondary" data-action="return-default">返回上传图片</button>
        <button class="btn secondary wide" data-action="save-original">放弃拆分并保存原模型</button>
        <button class="btn purple slim" data-action="open-split">再次拆分</button>
        <button class="btn primary wide" data-action="save-all">全部保存并生成至场景</button>
      </div>
    `;
  }

  return `
    <div class="action-bar">
      <button class="btn secondary" data-action="return-default">返回上传图片</button>
      <button class="btn primary" data-action="save-original">保存模型</button>
      <button class="btn purple" data-action="open-split">拆分并保存 <span class="new">NEW</span></button>
    </div>
  `;
}

function renderApp() {
  app.innerHTML = `
    ${renderSidebar()}
    <main class="content">
      <div class="main-grid">
        ${renderReference()}
        ${renderPreview()}
      </div>
      ${renderActions()}
      ${state.toast ? `<div class="toast">${escapeHtml(state.toast)}</div>` : ""}
    </main>
  `;
  renderModal();
}

function renderModal() {
  if (state.modal !== "split") {
    modalRoot.innerHTML = "";
    return;
  }
  const grades = [
    ["low", "粗略", "约 3~5 个部件"],
    ["middle", "中等", "约 6~9 个部件"],
    ["high", "细致", "约 10~15 个部件"]
  ];
  modalRoot.innerHTML = `
    <div class="overlay" data-action="close-modal">
      <section class="split-dialog" role="dialog" aria-modal="true">
        <div class="dialog-inner">
          <header class="dialog-head">
            <div class="dialog-title">拆分模型</div>
            <button class="dialog-close" data-action="close-modal">×</button>
          </header>
          <div class="split-config">
            <div class="config-left">
              <p class="config-title">选择拆分粒度</p>
              <div class="grade-list">
                ${grades.map(([id, title, sub]) => `
                  <button class="grade-card ${state.grade === id ? "active" : ""}" data-action="select-grade" data-grade="${id}">
                    <strong>${title}</strong>
                    <span>${sub}</span>
                  </button>
                `).join("")}
              </div>
            </div>
            <div class="config-right">
              <p class="config-title">预览（中等粒度示例）</p>
              <div class="split-preview-demo">
                <div class="mini-model">${modelHtml(true, true)}</div>
              </div>
              <p class="input-title">补充部件名称（可选）</p>
              <div class="nl-wrap">
                <textarea class="nl-input" id="partPrompt" maxlength="50" placeholder="例如：尾巴、右手、翅膀">${escapeHtml(state.prompt)}</textarea>
                <span class="count">${state.prompt.length}/50</span>
              </div>
              <p class="dialog-note">输入名词即可，系统会结合拆分粒度生成最终部件列表。</p>
            </div>
          </div>
          <div class="dialog-actions">
            <button class="btn secondary" data-action="close-modal">取消</button>
            <button class="btn primary" data-action="start-split">确认拆分</button>
          </div>
        </div>
      </section>
    </div>
  `;
}

function toast(text) {
  state.toast = text;
  renderApp();
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    state.toast = "";
    renderApp();
  }, 1600);
}

document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const button = target.closest("button");
  const action = target.getAttribute("data-action") || button?.getAttribute("data-action") || "";
  const grade = target.getAttribute("data-grade") || button?.getAttribute("data-grade") || "";

  if (action === "open-split") {
    state.modal = "split";
    renderModal();
    return;
  }
  if (action === "close-modal") {
    if (target.classList.contains("overlay") || button) {
      state.modal = null;
      renderModal();
    }
    return;
  }
  if (action === "select-grade" && grade) {
    state.grade = grade;
    renderModal();
    return;
  }
  if (action === "start-split") {
    state.modal = null;
    state.stage = "loading";
    renderApp();
    window.clearTimeout(state.splitTimer);
    state.splitTimer = window.setTimeout(() => {
      state.stage = "split-result";
      renderApp();
    }, 1300);
    return;
  }
  if (action === "return-default") {
    state.stage = "preview";
    state.prompt = "";
    toast("已返回上传图片");
    return;
  }
  if (action === "save-original") {
    toast("已保存原模型");
    return;
  }
  if (action === "save-all") {
    toast("已保存全部部件并生成至场景");
  }
});

document.addEventListener("input", (event) => {
  const target = event.target;
  if (target instanceof HTMLTextAreaElement && target.id === "partPrompt") {
    state.prompt = target.value.slice(0, 50);
    const counter = target.parentElement?.querySelector(".count");
    if (counter) counter.textContent = `${state.prompt.length}/50`;
    return;
  }
  if (target instanceof HTMLInputElement && target.id === "explodeRange") {
    state.explode = Number(target.value);
    renderApp();
  }
});

renderApp();
