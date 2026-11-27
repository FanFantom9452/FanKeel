// station-ui/src/v3/home/index.ts — 首頁組的兩頁：#/ 首頁、#/list 任務清單（main.tsx import './home'）。
import { registerPage } from '../pages';
import Home from './Home';
import TaskList from './TaskList';

registerPage('home', Home);
registerPage('list', TaskList);
