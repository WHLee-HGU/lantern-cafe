import {node,pic,btn,body,tools,openPage} from './ui.js';
import {teamMission} from './team-mission.js';
import {skyChallenge} from './sky-challenge.js';
import {companionSrc} from './keepsake-art.js';

export function workshop(key,lessons){
 const back=()=>workshop('workshop',lessons);
 if(key==='team')return teamMission(back);
 if(key==='challenge')return skyChallenge(back);
 openPage('workshop','Flight workshop','하늘길 알고리즘 워크숍');
 const handout=node('a','ws-handout btn','Handout ↓','활동 안내와 평가 예시 내려받기');
 handout.href='./workshop-handout.md';handout.download='Highbell-flight-workshop.md';
 tools.append(handout,btn('Lessons','강의 목록으로',lessons));
 body.append(node('p','ws-intro','Two practice rounds · No XP or grades. Keep your work before you leave.',
  '성적이나 XP에 반영되지 않는 연습입니다. 화면을 나가기 전에 활동 기록을 따로 보관하세요.'));
 const route=node('div','ws-pair');
 for(const [id,art,title,ko,kind,korean,copy,desc,action,actKo] of [
  ['team',5,'Whale mail','하늘고래 우편','Team mission · 3 roles','한 화면을 함께 쓰는 3인 팀 미션',
   'Is a network of shortest paths also the cheapest to build? Challenge the proposed tree, repair it after a storm, and defend one edge.',
   '최단 경로로 만든 연결망은 건설비도 최소일까요? 반례를 찾고 폭풍 뒤에 다시 연결한 뒤 간선 선택을 증명하세요.',
   'Start together','한 화면에서 역할 나누기'],
  ['challenge',22,'Star Run','별빛 항로','Challenge · Route exchange','경로 코드를 교환하는 경쟁 과제',
   'Bring home as many stars as you can with 64 fuel. Test your route in two winds, then verify a classmate’s score.',
   '연료 64로 최대한 많은 별을 모아 돌아오세요. 두 바람 조건에서 시험하고 친구의 코드를 검증하세요.',
   'Plan a route','경쟁 항로 설계하기']
 ]){
  const panel=node('article','ws-card'),hero=node('div','ws-banner');
  const name=node('div');
  name.append(node('small','',kind,korean),node('h3','',title,ko));hero.append(name,pic(companionSrc(art),''));
  panel.append(hero,node('p','',copy,desc),btn(action,actKo,()=>workshop(id,lessons),'solid'));route.append(panel);
 }
 const aside=node('section','ws-proof');
 aside.append(node('h3','','How would you catch a bad AI answer?','AI의 잘못된 답을 어떻게 발견할까요?'),
  node('p','','Before asking for help, predict what will happen. Ask a partner or an external AI for a competing idea. Test both on the same input.','도움을 요청하기 전에 먼저 결과를 예상하세요. 친구나 외부 AI에게 다른 아이디어를 구한 뒤 같은 입력으로 비교하세요.'),
  node('p','','Save one claim, a test that could disprove it, and the decision you changed. Include a proof or a measurable improvement.','주장 한 가지, 반증할 수 있는 테스트, 수정한 판단을 남기세요. 증명이나 측정한 개선 결과를 함께 기록하세요.'),
  node('small','','Only share the puzzle data with an external tool. No account or class information is needed.','외부 도구에는 문제 데이터만 전달하세요. 계정이나 수업 정보는 필요하지 않습니다.'));
 body.append(route,aside);
}
