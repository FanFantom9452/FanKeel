// station-ui/src/lazy/editor.tsx — 延後 bundle editor.js 的入口（共用介面「延後載入的 bundle」）：FileViewer 與 CodeMirror 只從這裡進來。
// Files.tsx、MobileFiles.tsx 以 await loadLazy('editor') 取用；app.js 不 import 這個檔。
import { FileViewer } from '@/components/FileViewer';

(window.__fkLazy ??= {}).editor = { FileViewer };
