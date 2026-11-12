// station-ui/src/main.tsx — v2 的入口：把 <App /> 掛到 index.html 的 #root。
// 不用 import() 也不讀 import.meta：IIFE 下前者切出的 chunk 在 file:// 會壞，後者是 undefined（design §2）。
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

const root = document.getElementById('root');
if (root) createRoot(root).render(<StrictMode><App /></StrictMode>);
