import programReviewApp, { injectProgramReviewLink } from "./program-review.js";

async function filterReviewInbox(response, request) {
  if (request.method !== "GET") return response;
  const url = new URL(request.url);
  if (url.pathname !== "/program-host/review") return response;
  if (response.status !== 200 || !String(response.headers.get("Content-Type") || "").includes("text/html")) return response;

  const body = await response.text();
  let removed = 0;
  let filtered = body.replace(/<section class="card">[\s\S]*?<\/section>/g, (section) => {
    if (
      section.includes('<span class="pill">revision_requested</span>') ||
      section.includes('<span class="pill">rejected</span>')
    ) {
      removed += 1;
      return "";
    }
    return section;
  });

  if (removed > 0 && !filtered.includes('class="submission"')) {
    filtered = filtered.replace("</main>", '<div class="empty">현재 검토할 제출물이 없습니다.</div></main>');
  }

  const headers = new Headers(response.headers);
  headers.delete("Content-Length");
  headers.set("X-NJS-Review-Guard", removed ? `filtered-${removed}` : "clean");
  return new Response(filtered, { status: response.status, headers });
}

const guardedProgramReviewApp = {
  async fetch(request, env, ctx) {
    const response = await programReviewApp.fetch(request, env, ctx);
    return filterReviewInbox(response, request);
  }
};

export { injectProgramReviewLink, filterReviewInbox };
export default guardedProgramReviewApp;
