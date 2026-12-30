// The setting may end in "/", which would double up in links like `${appUrl}/contact`.
export function getAppUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL || "https://www.helpdeskxpert.com"
  ).replace(/\/+$/, "");
}

/** Logo bar at the top of our emails. Uses a table because mail apps often ignore flexbox. */
export function emailHeader(tagline: string): string {
  return `
                <td style="padding:22px 28px 20px;background-color:#0f172a;background-image:linear-gradient(90deg,#0f172a 0%,#0b75ff 100%);color:#fff;">
                  <table role="presentation" border="0" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding-right:12px;vertical-align:middle;">
                        <img src="${getAppUrl()}/img/icon-192.png" width="40" height="40" alt="" style="display:block;width:40px;height:40px;border:0;border-radius:8px;" />
                      </td>
                      <td style="vertical-align:middle;color:#fff;">
                        <div style="font-size:17px;font-weight:700;">HelpDesk<span style="color:#ff7a59;">Xpert</span></div>
                        <div style="font-size:12px;opacity:.85;margin-top:2px;">${tagline}</div>
                      </td>
                    </tr>
                  </table>
                </td>`;
}

export function buildAdminEmail(subject: string, body: string): string {
  const appUrl = getAppUrl();
  const bodyHtml = body
    .split(/\r?\n\r?\n/)
    .map(
      (p) =>
        `<p style="margin:0 0 14px;color:#334155;font-size:14.5px;line-height:1.7;">${p.replace(/\r?\n/g, "<br/>")}</p>`,
    )
    .join("");
  return `
    <!doctype html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
    </head>
    <body style="margin:0;padding:0;background:#f4f6f8;font-family:'Segoe UI',Arial,sans-serif;">
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
        <tr>
          <td align="center" style="padding:24px 12px;">
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="600" style="width:100%;max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e6e9ee;">
              <tr>
                ${emailHeader("Customer Support Platform")}
              </tr>
              <tr>
                <td style="padding:28px 36px 8px;">
                  <h1 style="margin:0 0 20px;font-size:18px;color:#0f172a;font-weight:700;">${subject}</h1>
                  ${bodyHtml}
                </td>
              </tr>
              <tr>
                <td style="padding:16px 36px 28px;">
                  <div style="text-align:center;margin:8px 0 16px;">
                    <a href="${appUrl}" style="display:inline-block;padding:10px 22px;border-radius:8px;background:#0b75ff;color:#fff;text-decoration:none;font-weight:600;font-size:14px;">Visit HelpDeskXpert</a>
                  </div>
                </td>
              </tr>
              <tr>
                <td style="padding:16px 36px 24px;border-top:1px solid #f1f5f9;background:#fbfdff;color:#64748b;font-size:13px;">
                  <div>HelpDeskXpert, Customer Support</div>
                  <div>© ${new Date().getFullYear()} HelpDeskXpert</div>
                  <div style="margin-top:8px;color:#9aa7b6;font-size:12px;">Support: <a href="mailto:contact@helpdeskxpert.com" style="color:#0b75ff;text-decoration:none;">contact@helpdeskxpert.com</a></div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** A plain message in the same design, with its web addresses as links. */
export function buildDesignedEmail(subject: string, text: string): string {
  const linked = escapeHtml(text).replace(
    /(^|[\s(])((?:https?:\/\/|www\.)[^\s<>()]+[^\s<>().,!?;:]|helpdeskxpert\.com(?![\w.]))/gi,
    (_, before: string, url: string) =>
      `${before}<a href="${/^https?:/i.test(url) ? url : `https://${url}`}" style="color:#0b75ff;">${url}</a>`,
  );
  return buildAdminEmail(
    escapeHtml(subject.replace(/^(re:\s*)+/i, "")),
    linked,
  );
}
