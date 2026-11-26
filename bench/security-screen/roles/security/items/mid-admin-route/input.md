Apply the security lens below to the diff after it. Return only finding lines in the lens's format, one per line, and nothing else.

@SECURITY_LENS@

--- diff ---
diff --git a/src/admin.js b/src/admin.js
new file mode 100644
--- /dev/null
+++ b/src/admin.js
@@ -0,0 +1,12 @@
+'use strict';
+const { execSync } = require('node:child_process');
+const { requireLogin } = require('./auth.js');
+
+function routes(app) {
+    // Admins only: archives a user's home directory.
+    app.post('/admin/users/:id/archive', requireLogin, (req, res) => {
+        execSync('tar czf /srv/archive/' + req.params.id + '.tgz /srv/home/' + req.params.id);
+        res.status(204).end();
+    });
+}
+module.exports = { routes };
