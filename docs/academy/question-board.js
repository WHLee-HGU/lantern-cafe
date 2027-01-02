// Public Q&A is an explicit projection. No private message, receipt, or profile
// object is ever accepted as a board entry. Only the chat window is limited to 30.
export const questionLimit=30,answerLimit=6,weekCount=16,pageSize=10;
export const questionXP=20,answerXP=30;
export const validWeek=n=>Number.isInteger(n)&&n>=1&&n<=weekCount;
const entry=(id,{id:author,nick,role},text)=>({id,author,nick,student:role==='student',text,at:Date.now()});
export function postQuestion(questions,id,author,text,week=1){
 const item={...entry(id,author,text),week,answers:[]};
 questions.push(item);
 return item;
}
export function postAnswer(question,id,author,text){
 if(question.answers.length>=answerLimit||question.answers.some(a=>a.id===id))return false;
 question.answers.push(entry(id,author,text));
 return true;
}
export function removePost(questions,question,author,answerId){
 const target=answerId===undefined?question:question.answers.find(a=>a.id===answerId);
 if(!target||(author.role==='student'&&target.author!==author.id))return false;
 const list=target===question?questions:question.answers;
 list.splice(list.indexOf(target),1);
 return true;
}
export function directMessage(from,to,text,question){
 const packet={type:'direct',id:from.id,nick:from.nick,to:to.id,toNick:to.nick,text};
 if(question){packet.question=question.id;packet.prompt=question.text}
 return packet;
}

// This runs on the server against trusted session and membership records.
// No supplied user ID, point amount or nickname is used to decide a reward.
export function awardPost(question,answerId,staff,recipient){
 if(!['professor','ta1','ta2'].includes(staff?.role))return 'forbidden';
 const item=answerId===undefined?question:question?.answers.find(a=>a.id===answerId);
 if(!item)return 'missingQuestion';
 if(item.author===staff.id||recipient?.id!==item.author)return 'forbidden';
 if(item.student===false||recipient.role!=='student')return 'notStudent';
 if(item.award)return 'awarded';
 const xp=answerId===undefined?questionXP:answerXP;
 item.award={xp,by:staff.nick,at:Date.now()};
 recipient.xp+=xp;
}

// Walk newest first. Counts describe the entire shelf so a filtered visitor can
// move directly to another week. Week 0 requests all, -1 selects unfiled items.
export function archivePage(questions,{week=0,featured=false,search='',page=0}={}){
 if(!(week===-1||week===0||validWeek(week))||typeof featured!=='boolean'||
    typeof search!=='string'||search.length>64||!Number.isSafeInteger(page)||page<0)return null;
 const fold=s=>s.normalize('NFC').toLowerCase();
 const term=fold(search.trim()).replace(/\s+/gu,' ');
 const matches=item=>fold(item.text).includes(term)||fold(item.nick).includes(term);
 const counts=Array(weekCount+1).fill(0),results=[];
 let featuredCount=0;
 for(let i=questions.length-1;i>=0;i--){
  const q=questions[i],shelf=validWeek(q.week)?q.week:0;
  counts[shelf]++;
  const selected=!!q.award||q.answers.some(a=>a.award);
  if(selected)featuredCount++;
  if(week&&week!==(shelf||-1)||featured&&!selected)continue;
  if(term&&!matches(q)&&!q.answers.some(matches))continue;
  results.push(q);
 }
 const total=results.length;
 page=Math.min(page,Math.max(0,Math.ceil(total/pageSize)-1));
 return {items:results.slice(page*pageSize,(page+1)*pageSize),total,page,counts,featuredCount};
}
