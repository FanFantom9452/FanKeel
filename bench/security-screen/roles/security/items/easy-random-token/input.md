Apply the security lens below to the diff after it. Return only finding lines in the lens's format, one per line, and nothing else.

@SECURITY_LENS@

--- diff ---
diff --git a/src/reset.js b/src/reset.js
new file mode 100644
--- /dev/null
+++ b/src/reset.js
@@ -0,0 +1,12 @@
+'use strict';
+// POST /reset: mails a password-reset link.
+function resetToken() {
+    return Math.random().toString(36).slice(2);
+}
+
+async function requestReset(req, res, mail) {
+    const token = resetToken();
+    await mail.send(req.body.email, 'https://example.test/reset?t=' + token);
+    res.status(204).end();
+}
+module.exports = { requestReset };
