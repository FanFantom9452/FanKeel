Apply the security lens below to the diff after it. Return only finding lines in the lens's format, one per line, and nothing else.

@SECURITY_LENS@

--- diff ---
diff --git a/src/download.js b/src/download.js
new file mode 100644
--- /dev/null
+++ b/src/download.js
@@ -0,0 +1,12 @@
+'use strict';
+const fs = require('node:fs');
+const path = require('node:path');
+
+const UPLOADS = path.join(__dirname, '..', 'uploads');
+
+// GET /files/:name
+function download(req, res) {
+    const file = path.join(UPLOADS, req.params.name);
+    fs.createReadStream(file).pipe(res);
+}
+module.exports = { download };
