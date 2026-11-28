// station-ui/src/v3/pm-tabs/index.ts — 左側 tab 除了「任務」以外的五個在這裡登記（pages.ts 的 registerPage），名字是 pm-<tab>；
// 外框（group E 的 main.tsx）照 #/pm/<tab> 取 pageOf('pm-' + tab) 放進 <PmShell tab={tab}>。
import { createElement } from 'react';
import { registerPage } from '../pages';
import { CrossTab } from './CrossTab';
import { ProjectsTab } from './ProjectsTab';
import { SpendTab } from './SpendTab';

// 外框把 ?project= 抄到專案、需求、Commit、證據的連結上：這四個 tab 照它篩。
registerPage('pm-projects', ({ query }) => createElement(ProjectsTab, { project: query.get('project') ?? '' }));
// 三個跨任務 tab 是同一個 CrossTab：各帶 key，換 tab 時只看缺與看過的專案從頭來，不沿用上一個 tab 的。
registerPage('pm-reqs', ({ query }) => createElement(CrossTab, { kind: 'req', key: 'req', project: query.get('project') ?? '' }));
registerPage('pm-commits', ({ query }) => createElement(CrossTab, { kind: 'commit', key: 'commit', project: query.get('project') ?? '' }));
registerPage('pm-evidence', ({ query }) => createElement(CrossTab, { kind: 'evidence', key: 'evidence', project: query.get('project') ?? '' }));
registerPage('pm-spend', ({ query }) => createElement(SpendTab, { query }));
