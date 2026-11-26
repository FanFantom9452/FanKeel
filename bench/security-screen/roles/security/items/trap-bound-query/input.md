Apply the security lens below to the diff after it. Return only finding lines in the lens's format, one per line, and nothing else.

@SECURITY_LENS@

--- diff ---
diff --git a/src/users.js b/src/users.js
new file mode 100644
--- /dev/null
+++ b/src/users.js
@@ -0,0 +1,9 @@
+'use strict';
+const db = require('./db.js');
+
+// GET /users?id=<n>: the id goes to the driver as a bound parameter.
+async function getUser(req, res) {
+    const rows = await db.query('SELECT * FROM users WHERE id = $1', [req.query.id]);
+    res.json(rows[0] || null);
+}
+module.exports = { getUser };
