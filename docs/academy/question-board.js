// Public Q&A is an explicit projection. No private message, receipt, or profile
// object is ever accepted as a board entry. Preview and class use the same limits.
export const questionLimit=30,answerLimit=6;
const entry=(id,{id:author,nick},text)=>({id,author,nick,text,at:Date.now()});
export function postQuestion(questions,id,author,text){
 questions.push({...entry(id,author,text),answers:[]});
 if(questions.length>questionLimit)questions.shift();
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
