// station-ui/src/App.tsx — spike：一個用 Tailwind class 的 React 元件，證明 IIFE 從 file:// 跑得起來。
export default function App() {
  return (
    <div data-v2-ready="1" className="min-h-dvh bg-neutral-950 p-8 text-sm text-neutral-100">
      <p className="font-semibold">station v2</p>
    </div>
  );
}
