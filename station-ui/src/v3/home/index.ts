// station-ui/src/v3/home/index.ts — 首頁組剩下的一頁：#/list 任務清單（main.tsx import './home'）。#/ 由 PM 外框接（route.ts pmOf），舊首頁已刪（station-ui-31）。
import { registerPage } from '../pages';
import TaskList from './TaskList';

registerPage('list', TaskList);
