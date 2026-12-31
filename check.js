
const $ = id => document.getElementById(id);
let questions = [];
let saveTimer;
function playEffect(id){
  if(localStorage.getItem('turnadoSoundEffects')==='off') return;
  const audio=$(id); if(!audio) return;
  try{audio.pause();audio.currentTime=0;const p=audio.play();if(p&&typeof p.catch==='function')p.catch(()=>{});}catch(e){}
}

function parseCSV(text, delimiter) {
  const rows=[]; let row=[], cell="", quoted=false;
  text=String(text??"").replace(/^\uFEFF/,"");
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){
      if(c==='"' && text[i+1]==='"'){cell+='"';i++}
      else if(c==='"') quoted=false;
      else cell+=c;
    } else {
      if(c==='"') quoted=true;
      else if(c===delimiter){row.push(cell);cell=""}
      else if(c==='\n'){row.push(cell);rows.push(row);row=[];cell=""}
      else if(c!=='\r') cell+=c;
    }
  }
  row.push(cell); if(row.some(v=>v.trim()!=="")) rows.push(row);
  return rows;
}
function detectDelimiter(text){
  const sample=String(text??"").split(/\r?\n/).filter(x=>x.trim()).slice(0,8).join("\n");
  const counts=[",",";","\t"].map(d=>{let n=0,q=false;for(let i=0;i<sample.length;i++){if(sample[i]==='"'){if(q&&sample[i+1]==='"')i++;else q=!q}else if(!q&&sample[i]===d)n++}return {d,n}});
  counts.sort((a,b)=>b.n-a.n); return counts[0].n?counts[0].d:",";
}
function norm(s){return String(s||"").toLowerCase().replace(/[\r\n]+/g," ").replace(/[^a-z0-9]/g,"")}
function findHeaderIndex(headers, names){return headers.findIndex(h=>names.includes(norm(h)))}
function convertRows(rows){
  if(!rows.length) return [];
  // Blooket exports may include a title/instructions row before the actual header.
  let headerRow=-1,map=null;
  for(let r=0;r<Math.min(rows.length,8);r++){
    const h=rows[r].map(norm);
    const qi=findHeaderIndex(h,["question","questiontext","prompt"]);
    const a1=findHeaderIndex(h,["answer1","answer1optional","option1","choice1"]);
    const a2=findHeaderIndex(h,["answer2","answer2optional","option2","choice2"]);
    const a3=findHeaderIndex(h,["answer3","answer3optional","option3","choice3"]);
    const a4=findHeaderIndex(h,["answer4","answer4optional","option4","choice4"]);
    const ci=findHeaderIndex(h,["correctanswer","correctanswers","correctanswernumber","correctanswernumber","correct"]);
    if(qi>=0&&a1>=0&&a2>=0&&a3>=0&&a4>=0&&ci>=0){headerRow=r;map={q:qi,a:[a1,a2,a3,a4],c:ci};break}
  }
  const out=[],start=headerRow>=0?headerRow+1:0;
  for(let r=start;r<rows.length;r++){
    const cells=rows[r]; if(!cells.some(x=>String(x).trim())) continue;
    let q,answers,correct;
    if(map){q=cells[map.q]??"";answers=map.a.map(i=>cells[i]??"");correct=cells[map.c]??"";}
    else{
      let offset=0;
      if(cells.length>=8&&/^\d+$/.test(String(cells[0]).trim()))offset=1;
      q=cells[offset]??"";answers=[1,2,3,4].map(i=>cells[offset+i]??"");
      correct=cells.length-offset>=7?cells[offset+6]:cells[offset+5];
    }
    q=String(q??"").trim();answers=answers.map(a=>String(a??"").trim());
    if(!q||answers.some(a=>!a)) continue; // skip blank Blooket template rows and incomplete records
    const c=String(correct??"").trim();let ci=Number(c);
    if(!Number.isInteger(ci)||ci<1||ci>4){const m=answers.findIndex(a=>a.toLowerCase()===c.toLowerCase());ci=m>=0?m+1:0;}
    if(!ci) continue;
    out.push({question:q,answers,correct:ci-1});
  }
  return out;
}
function normaliseQuestions(list){
  if(!Array.isArray(list))throw Error("Questions must be an array");
  return list.map((q,i)=>{
    const question=String(q.question??q.Question??"").trim();
    const answers=Array.isArray(q.answers)?[0,1,2,3].map(j=>String(q.answers[j]??"")): [q.answer1,q.answer2,q.answer3,q.answer4].map(x=>String(x??""));
    let correct=Number(q.correct??q.correctAnswer??q.correct_answer);
    if(!Number.isInteger(correct)||correct<0||correct>3)throw Error(`Question ${i+1} has an invalid correct answer`);
    if(!question||answers.some(a=>!a.trim()))throw Error(`Question ${i+1} is incomplete`);
    return {question,answers,correct};
  });
}
function showStatus(message,type="notice"){
  const el=$("importStatus");el.textContent=message;el.className="notice "+(type==="error"?"error":type==="success"?"success":"");
}
function importText(text){
  try{
    const rows=parseCSV(text,detectDelimiter(text));
    const imported=convertRows(rows);
    if(!imported.length){showStatus("No complete questions with a valid correct answer were found. Check the CSV headings and answer key.","error");return false}
    questions=imported;render();showStatus(`Imported ${imported.length} question${imported.length===1?"":"s"}. You can now edit them below or save them to My Quizzes.`,"success");saveLocal();return true;
  }catch(e){console.error(e);showStatus("The CSV could not be read: "+e.message,"error");return false}
}
function render(){
  const root=$("questions");root.innerHTML="";
  $("emptyState").classList.toggle("hidden",questions.length>0);
  $("questionCount").textContent=`${questions.length} question${questions.length===1?"":"s"}`;
  questions.forEach((q,i)=>{
    const card=document.createElement("div");card.className="question";
    const head=document.createElement("div");head.className="qhead";
    const num=document.createElement("span");num.className="qnum";num.textContent=`Question ${i+1}`;
    const del=document.createElement("button");del.className="danger small";del.textContent="Delete";del.onclick=()=>{questions.splice(i,1);render();saveLocal()};
    head.append(num,del);card.append(head);
    const qLabel=document.createElement("label");qLabel.textContent="Question";
    const qInput=document.createElement("textarea");qInput.style.minHeight="66px";qInput.value=q.question;qInput.oninput=()=>{q.question=qInput.value;saveLocal()};
    card.append(qLabel,qInput);
    const ansGrid=document.createElement("div");ansGrid.className="answers";
    q.answers.forEach((a,j)=>{
      const wrap=document.createElement("div");const lab=document.createElement("label");lab.textContent=`Answer ${j+1}`;
      const line=document.createElement("div");line.className="answer-line";
      const inp=document.createElement("input");inp.type="text";inp.value=a;inp.className=q.correct===j?"correct":"";
      inp.oninput=()=>{q.answers[j]=inp.value;saveLocal()};
      const radio=document.createElement("input");radio.type="radio";radio.name=`correct-${i}`;radio.checked=q.correct===j;radio.title="Set as correct answer";radio.style.width="20px";
      radio.onchange=()=>{q.correct=j;render();saveLocal()};
      line.append(inp,radio);if(q.correct===j){const tag=document.createElement("span");tag.className="answer-tag";tag.textContent="Correct";line.append(tag)}
      wrap.append(lab,line);ansGrid.append(wrap);
    });
    card.append(ansGrid);
    const hint=document.createElement("div");hint.className="muted small";hint.style.marginTop="12px";hint.textContent="Select the radio button beside the correct answer.";
    card.append(hint);root.append(card);
  });
}
function saveLocal(){
  clearTimeout(saveTimer);$("savedStatus").textContent="Saving…";
  saveTimer=setTimeout(()=>{try{localStorage.setItem("classroomQuizPrototype",JSON.stringify(questions));$("savedStatus").textContent="Saved on this device"}catch(e){$("savedStatus").textContent="Browser storage unavailable"}},250);
}
function download(name,content,type){
  const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);
}
$("importPaste").onclick=()=>importText($("csvText").value);
$("clearPaste").onclick=()=>{$("csvText").value="";$("importStatus").classList.add("hidden")};
$("sample").onclick=()=>{$("csvText").value="1;What is the capital of France?;London;Paris;Madrid;Rome;20;2\n2;Which word is a verb?;Quickly;Beautiful;Run;Blue;15;3\n3;What is 5 x 6?;11;25;30;35;20;3";importText($("csvText").value)};
$("csvFile").onchange=async e=>{const f=e.target.files[0];if(f)importText(await f.text());e.target.value=""};
$("addQuestion").onclick=()=>{questions.push({question:"",answers:["","","",""],correct:0});render();saveLocal()};
$("exportCsv").onclick=()=>{
  const rows=[["Question","Answer 1","Answer 2","Answer 3","Answer 4","Correct answer"]];
  questions.forEach(q=>rows.push([q.question,...q.answers,q.correct+1]));
  const csv=rows.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(";")).join("\r\n");
  download("classroom-quiz.csv","\uFEFF"+csv,"text/csv;charset=utf-8");
};
$("downloadJson").onclick=()=>download("classroom-quiz.json",JSON.stringify({format:"classroom-quiz-v1",questions},null,2),"application/json");
$("jsonFile").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());if(!Array.isArray(data.questions))throw Error();questions=normaliseQuestions(data.questions);render();saveLocal();showStatus("Saved quiz opened successfully.","success")}catch(err){showStatus("That file doesn't look like a saved quiz from this prototype.","error")}e.target.value=""};
$("resetQuiz").onclick=()=>{if(confirm("Clear all questions from this quiz?")){questions=[];render();saveLocal();showStatus("Quiz cleared.","success")}};
setDeliveryMode(false);
try{const saved=localStorage.getItem("classroomQuizPrototype");if(saved){questions=normaliseQuestions(JSON.parse(saved));render();$("savedStatus").textContent="Restored from this device"}}catch(e){}

// --- ArUco MIP 36h12 scanner ---
let liveIndex=-1, liveScores={}, answeredThisQuestion=new Set(), scannedTeams=new Set(), pendingScan=null, stream=null, scanLoop=false, quizFinished=false;
const TEAM_IDS=Array.from({length:8},(_,i)=>`T${i+1}`);
const video=$('video'), canvas=$('scanCanvas'), ctx=canvas.getContext('2d',{willReadFrequently:true});
let arucoDetector=null, stableCandidate=null, stableCount=0, lastScanAt=0, scanAgainAfter=0;
try { if (window.AR && AR.Detector) arucoDetector=new AR.Detector({dictionaryName:'ARUCO_MIP_36h12',maxHammingDistance:5}); } catch(e) {}
function playMessage(t,kind='notice'){const e=$('playStatus');e.textContent=t;e.className='notice '+(kind==='error'?'error':kind==='success'?'success':'')}
function showLiveQuestion(){
 const q=questions[liveIndex];$('playQuestion').classList.remove('hidden');
 $('playQuestion').classList.add('live-question');
 $('playQuestion').innerHTML=`<div class="qnum">QUESTION ${liveIndex+1} OF ${questions.length}</div><h3>${escapeHtml(q.question)}</h3><div class="live-options">${q.answers.map((a,i)=>`<div class="live-option"><strong>${'ABCD'[i]}.</strong><span>${escapeHtml(a)}</span></div>`).join('')}</div>`;
 $('nextQuestion').disabled=liveIndex>=questions.length-1;
 $('finishQuiz').disabled=false;
 answeredThisQuestion=new Set();pendingScan=null;stableCandidate=null;stableCount=0;$('confirmScan').disabled=true;$('scanResult').classList.remove('correct','incorrect');$('scanResult').textContent='Ready to scan';
}
function escapeHtml(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderScores(){ const teams=TEAM_IDS.filter(id=>scannedTeams.has(id)); $('scoreboard').innerHTML=teams.length?teams.map(id=>`<div class="score"><span>${id}</span><strong>${liveScores[id]||0}</strong><small>points</small></div>`).join(''):'<div class="muted">No teams scanned yet.</div>'; }
function renderScorePopup(){
 const teams=TEAM_IDS.filter(id=>scannedTeams.has(id));
 $('scorePopupBoard').innerHTML=teams.length?teams.map(id=>`<div class="score"><span>${id}</span><strong>${liveScores[id]||0}</strong><small>points</small></div>`).join(''):'<div class="muted">No teams have confirmed an answer yet.</div>';
}
$('showScores').onclick=()=>{renderScorePopup();$('scorePopup').classList.remove('hidden')};
$('scorePopupClose').onclick=()=>{$('scorePopup').classList.add('hidden')};
$('scorePopup').onclick=e=>{if(e.target===$('scorePopup'))$('scorePopup').classList.add('hidden')};
function setDeliveryMode(active){
 ['importSection','editSection','fileSection','homeScreen','optionsSection'].forEach(id=>$(id).classList.toggle('hidden',true));
 $('playPanel').classList.toggle('delivery-mode',active);
 $('startQuiz').classList.toggle('hidden',active);
 $('showScores').disabled=!active;
 $('playInstructions').textContent=active
  ? 'Delivery mode: questions are read-only. Scan a team card, check the detected answer, then confirm it.'
  : 'Start the quiz, then scan one team card at a time. The ArUco marker identifies the team and its rotation indicates the answer. Each team can score once per question.';
}
$('startQuiz').onclick=()=>{
 if(!questions.length){playMessage('Import at least one question first.','error');return}
 playEffect('soundPlay');quizFinished=false;liveIndex=0;liveScores=Object.fromEntries(TEAM_IDS.map(x=>[x,0]));scannedTeams=new Set();renderScores();renderScorePopup();$('scorePopup').classList.add('hidden');setDeliveryMode(true);showLiveQuestion();
 $('finalResults').classList.add('hidden');$('startQuiz').disabled=true;$('finishQuiz').disabled=false;
 $('startCamera').disabled=false;playMessage('Quiz started. Start the camera when ready.','success');
};
$('nextQuestion').onclick=()=>{if(quizFinished||liveIndex<0||liveIndex>=questions.length-1)return;liveIndex++;showLiveQuestion();playMessage('Next question. Previously answered teams are unlocked.','success')};
function stopCameraStream(){
 scanLoop=false;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
 $('stopCamera').disabled=true;$('startCamera').disabled=quizFinished||liveIndex<0;
}
function finishQuiz(){
 if(liveIndex<0||quizFinished)return;
 playEffect('soundFinish');
 quizFinished=true;stopCameraStream();pendingScan=null;stableCandidate=null;stableCount=0;
 $('confirmScan').disabled=true;$('nextQuestion').disabled=true;$('finishQuiz').disabled=true;
 $('startCamera').disabled=true;$('startQuiz').disabled=true;
 const ranked=TEAM_IDS.filter(id=>scannedTeams.has(id)).map(id=>({id,score:liveScores[id]||0})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 const highest=ranked.length?ranked[0].score:0;const leaders=ranked.filter(x=>x.score===highest);
 let message='';
 if(!ranked.length)message='No team cards were scanned, so there is no result to display.';
 else if(highest===0)message='No points scored — no winner this time.';
 else if(leaders.length===1)message=`Winner: ${leaders[0].id} with ${highest} point${highest===1?'':'s'}!`;
 else message=`It's a tie! ${leaders.map(x=>x.id).join(' and ')} share the lead with ${highest} points each.`;
 $('winnerMessage').textContent=message;
 $('finalScoreboard').innerHTML=ranked.length?ranked.map(x=>`<div class="score ${highest>0&&x.score===highest?'top-score':''}"><span>${x.id}</span><strong>${x.score}</strong><small>point${x.score===1?'':'s'}</small></div>`).join(''):'<div class="muted">No participating teams.</div>';
 $('playQuestion').classList.add('hidden');document.querySelector('#playPanel .camera-wrap').classList.add('hidden');$('scanResult').classList.add('hidden');$('confirmScan').parentElement.classList.add('hidden');$('scoreboardTitle').classList.add('hidden');$('scoreboard').classList.add('hidden');$('playInstructions').classList.add('hidden');$('playStatus').classList.add('hidden');document.querySelector('#playPanel .delivery-toolbar').classList.add('hidden');$('finalResults').classList.remove('hidden');$('finalResults').scrollIntoView({block:'start',behavior:'smooth'});
}
$('finishQuiz').onclick=finishQuiz;
$('newQuiz').onclick=()=>{
 stopCameraStream();quizFinished=false;liveIndex=-1;liveScores=Object.fromEntries(TEAM_IDS.map(id=>[id,0]));scannedTeams=new Set();renderScores();pendingScan=null;answeredThisQuestion=new Set();stableCandidate=null;stableCount=0;
 $('finalResults').classList.add('hidden');$('playQuestion').classList.add('hidden');document.querySelector('#playPanel .camera-wrap').classList.remove('hidden');$('scanResult').classList.remove('hidden');$('confirmScan').parentElement.classList.remove('hidden');$('scoreboardTitle').classList.remove('hidden');$('scoreboard').classList.remove('hidden');$('playInstructions').classList.remove('hidden');$('playStatus').classList.remove('hidden');document.querySelector('#playPanel .delivery-toolbar').classList.remove('hidden');$('scorePopup').classList.add('hidden');setDeliveryMode(false);$('startQuiz').classList.remove('hidden');$('startQuiz').disabled=false;$('nextQuestion').disabled=true;$('finishQuiz').disabled=true;$('startCamera').disabled=true;$('confirmScan').disabled=true;
 $('scanResult').textContent='Ready to scan';playMessage('Ready to set up a new quiz. Your questions have been kept.');
};
$('startCamera').onclick=async()=>{
 if(!arucoDetector){playMessage('ArUco detector library did not load. Check the internet connection and reload this page.','error');return}
 try{
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});
  video.srcObject=stream;await video.play();playEffect('soundCamera');$('stopCamera').disabled=false;$('startCamera').disabled=true;scanLoop=true;scanFrame();playMessage('Camera running. Show the marker side of one card.','success');
 }catch(e){playMessage('Could not start camera: '+e.message+'. Check camera permission and use the localhost address.','error')}
};
$('stopCamera').onclick=()=>{stopCameraStream();playMessage('Camera stopped.')};
$('confirmScan').onclick=()=>{
 if(!pendingScan)return;const {team,answer}=pendingScan;
 if(answeredThisQuestion.has(team)){playMessage(`${team} has already answered this question.`,'error');return}
 const correct=questions[liveIndex].correct===answer;
 scannedTeams.add(team);
 if(correct)liveScores[team]=(liveScores[team]||0)+1;
 answeredThisQuestion.add(team);renderScores();renderScorePopup();
 $('scanResult').classList.remove('correct','incorrect');
 $('scanResult').classList.add(correct?'correct':'incorrect');
 $('scanResult').textContent=`TEAM ${team} · ANSWER RECORDED · ${correct?'CORRECT':'INCORRECT'}`;
 $('confirmScan').disabled=true;pendingScan=null;
 playMessage(`${team}'s answer registered. ${correct?'One point awarded.':'No point awarded.'}`,'success');
};
function markerRotation(marker){
 // js-aruco2 returns corners normalised to the marker's decoded top-left.
 // The top edge vector therefore gives the marker's physical rotation in the camera image.
 const a=marker.corners[0], b=marker.corners[1];
 let deg=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
 if(deg<0)deg+=360;
 return deg;
}
function rotationToAnswer(deg){
 // Provisional mapping: upright marker = A; 90/180/270-degree rotations = B/C/D.
 // The printed two-sided card must be calibrated against the student-facing arrows.
 return Math.round(deg/90)%4;
}
async function scanFrame(){
 if(!scanLoop)return;
 if(video.readyState>=2){
  const w=video.videoWidth,h=video.videoHeight;
  if(w&&h){canvas.width=Math.min(w,720);canvas.height=Math.round(h*canvas.width/w);ctx.drawImage(video,0,0,canvas.width,canvas.height);
   try{
    const imageData=ctx.getImageData(0,0,canvas.width,canvas.height);
    const markers=arucoDetector.detect(imageData);
    if(markers.length){
     // Only one card should be presented at a time; choose the largest detected marker.
     const marker=markers.map(m=>({m,area:Math.abs((m.corners[0].x*m.corners[1].y-m.corners[1].x*m.corners[0].y)+(m.corners[1].x*m.corners[2].y-m.corners[2].x*m.corners[1].y)+(m.corners[2].x*m.corners[3].y-m.corners[3].x*m.corners[2].y)+(m.corners[3].x*m.corners[0].y-m.corners[0].x*m.corners[3].y))})).sort((a,b)=>b.area-a.area)[0].m;
     const teamNum=Number(marker.id)+1;
     if(teamNum>=1&&teamNum<=8){
      const team=`T${teamNum}`,deg=markerRotation(marker),answer=rotationToAnswer(deg),key=`${team}:${answer}`;
      if(Date.now()<scanAgainAfter){stableCandidate=null;stableCount=0;}else if(key===stableCandidate)stableCount++;else{stableCandidate=key;stableCount=1}
      if(answeredThisQuestion.has(team)){stableCandidate=null;stableCount=0;}
      else if(stableCount>=3&&Date.now()-lastScanAt>900){
       pendingScan={team,answer};lastScanAt=Date.now();playEffect('soundCorrect');
       $('scanResult').classList.remove('correct','incorrect');
       $('scanResult').textContent=`Team ${team}  ·  Option ${'ABCD'[answer]}`;
       $('confirmScan').disabled=false;
      } else if(!pendingScan){$('scanResult').textContent=`Scanning ${team}…`}
     } else {$('scanResult').textContent=`Unassigned marker ID ${marker.id}.`;$('confirmScan').disabled=true}
    } else {stableCandidate=null;stableCount=0}
   }catch(e){$('scanResult').textContent='Marker processing error: '+e.message}
  }
 }
 if(scanLoop)requestAnimationFrame(scanFrame);
}


// ===== Turnado navigation (inside the application script) =====
(function(){
 const hide=id=>$(id).classList.add('hidden');
 const show=id=>$(id).classList.remove('hidden');
 function stopAndReset(){
   hide('headerHomeButton');
   try{stopCameraStream()}catch(e){}
   try{setDeliveryMode(false)}catch(e){}
   if(stream){try{stream.getTracks().forEach(t=>t.stop())}catch(e){} stream=null}
   scanLoop=false;video.srcObject=null;
   quizFinished=false;liveIndex=-1;pendingScan=null;stableCandidate=null;stableCount=0;
   answeredThisQuestion=new Set();scannedTeams=new Set();
   liveScores=Object.fromEntries(TEAM_IDS.map(id=>[id,0]));
   ['scorePopup','finalResults','savedQuizDialog','playQuestion','playPanel','editSection','importSection','fileSection','optionsSection','myQuizzesSection','quizChoiceDialog'].forEach(hide);
   show('homeScreen');
   $('startQuiz').disabled=false;$('nextQuestion').disabled=true;$('finishQuiz').disabled=true;
   $('startCamera').disabled=true;$('stopCamera').disabled=true;$('confirmScan').disabled=true;
   renderScores();renderScorePopup();
 }
 function showEditor(){
   hide('headerHomeButton');
   ['homeScreen','optionsSection','myQuizzesSection','importSection','playPanel','fileSection'].forEach(hide);show('editSection');
 }
 function showOptions(){
   hide('headerHomeButton');
   ['homeScreen','myQuizzesSection','importSection','editSection','playPanel','fileSection'].forEach(hide);show('optionsSection');
 }
 function startDelivery(){
   if(!questions.length){alert('Please load a quiz or add at least one question first.');return}
   show('headerHomeButton');
   ['homeScreen','optionsSection','myQuizzesSection','importSection','editSection','fileSection'].forEach(hide);
   show('playPanel');$('startQuiz').classList.remove('hidden');$('startQuiz').disabled=false;$('startQuiz').click();
 }
 function readPresets(){try{const p=JSON.parse(localStorage.getItem('turnadoPresets')||'[]');return Array.isArray(p)?p:[]}catch(e){return []}}
 function renderMyQuizzes(){
   const list=$('myQuizzesList');list.innerHTML='';const presets=readPresets();
   $('myQuizzesEmpty').classList.toggle('hidden',presets.length>0);
   presets.forEach((preset,index)=>{
     const row=document.createElement('div');row.className='saved-quiz';
     const info=document.createElement('div');
     const title=document.createElement('div');title.className='saved-quiz-title';title.textContent=preset.name||'Untitled quiz';
     const count=document.createElement('div');count.className='muted small';count.textContent=`${Array.isArray(preset.questions)?preset.questions.length:0} questions`;
     info.append(title,count);
     const actions=document.createElement('div');actions.className='saved-quiz-actions';
     const play=document.createElement('button');play.textContent='PLAY';play.onclick=()=>loadPreset(index,'play');
     const edit=document.createElement('button');edit.className='secondary';edit.textContent='EDIT';edit.onclick=()=>loadPreset(index,'edit');
     const del=document.createElement('button');del.className='danger';del.textContent='DELETE';del.onclick=()=>{if(confirm(`Delete “${preset.name||'Untitled quiz'}”?`)){const fresh=readPresets();fresh.splice(index,1);localStorage.setItem('turnadoPresets',JSON.stringify(fresh));renderMyQuizzes();}};
     actions.append(play,edit,del);row.append(info,actions);list.append(row);
   });
 }
 function showMyQuizzes(){stopAndReset();hide('homeScreen');hide('optionsSection');show('myQuizzesSection');renderMyQuizzes();}
 function loadPreset(index,mode){
   const preset=readPresets()[index];if(!preset||!Array.isArray(preset.questions)){alert('This saved quiz could not be opened.');return;}
   questions=normaliseQuestions(preset.questions);$('quizName').value=preset.name||'My quiz';render();
   hide('myQuizzesSection');if(mode==='edit')showEditor();else startDelivery();
 }
 function askEditOrPlay(){
   show('quizChoiceDialog');
 }
 $('quizChoiceEdit').addEventListener('click',()=>{hide('quizChoiceDialog');showEditor()});
 $('quizChoicePlay').addEventListener('click',()=>{hide('quizChoiceDialog');startDelivery()});
 function saveCurrentQuiz(){const name=$('quizName').value.trim()||'Imported quiz';const presets=readPresets();const idx=presets.findIndex(p=>(p.name||'').toLowerCase()===name.toLowerCase());if(idx>=0){if(!confirm(`A quiz named “${name}” already exists. Replace it?`))return false;presets[idx]={name,questions:JSON.parse(JSON.stringify(questions))};}else presets.push({name,questions:JSON.parse(JSON.stringify(questions))});localStorage.setItem('turnadoPresets',JSON.stringify(presets));show('savedQuizDialog');return true;}
 $('quizChoiceSave').addEventListener('click',saveCurrentQuiz);
 $('savedGoMyQuizzes').addEventListener('click',()=>{hide('savedQuizDialog');hide('quizChoiceDialog');showMyQuizzes()});
 $('savedContinue').addEventListener('click',()=>hide('savedQuizDialog'));
 function loadSampleQuiz(){
   const sample='1;What is the capital of France?;London;Paris;Madrid;Rome;20;2\n2;Which word is a verb?;Quickly;Beautiful;Run;Blue;15;3\n3;What is 5 x 6?;11;25;30;35;20;3';
   $('quizName').value='Sample quiz';$('csvText').value=sample;importText(sample);
 }
 $('loadQuizButton').addEventListener('click',()=>$('homeFile').click());
 $('homeFile').addEventListener('change',async e=>{
   const f=e.target.files&&e.target.files[0];if(!f)return;
   try{
     const content=await f.text();
     let loaded=false;
     if(/\.json$/i.test(f.name)){
       const data=JSON.parse(content);let list=Array.isArray(data)?data:data.questions;if(!Array.isArray(list))throw Error('Missing questions array');
       const parsed=normaliseQuestions(list);if(!parsed.length)throw Error('No questions found');
       questions=parsed;$('quizName').value=data.name||f.name.replace(/\.json$/i,'');render();saveLocal();loaded=true;
     }else{
       const parsed=importText(content);if(parsed){$('quizName').value=f.name.replace(/\.csv$/i,'')||'Loaded quiz';loaded=true;}
     }
     if(loaded)askEditOrPlay();
   }catch(err){console.error(err);alert('Could not load this quiz file. Please check that it is a valid Turnado CSV or JSON file.')}
   e.target.value='';
 });
 $('newQuizButton').addEventListener('click',()=>{
   stopAndReset();questions=[];$('quizName').value='My quiz';render();saveLocal();showEditor();
 });
 $('optionsButton').addEventListener('click',showOptions);
 $('myQuizzesButton').addEventListener('click',showMyQuizzes);
 $('myQuizzesHomeButton').addEventListener('click',stopAndReset);
 $('optionsHomeButton').addEventListener('click',stopAndReset);
 $('headerHomeButton').addEventListener('click',stopAndReset);
 document.querySelectorAll('.home-nav').forEach(btn=>btn.addEventListener('click',stopAndReset));
 $('playFromEditor').addEventListener('click',startDelivery);
 $('savePreset').addEventListener('click',()=>{
   const name=$('quizName').value.trim()||'My quiz';
   if(!questions.length){alert('Add at least one question before saving.');return}
   let presets=[];try{presets=JSON.parse(localStorage.getItem('turnadoPresets')||'[]')}catch(e){}
   const idx=presets.findIndex(p=>p.name.toLowerCase()===name.toLowerCase());
   const item={name,questions:JSON.parse(JSON.stringify(questions))};
   if(idx>=0)presets[idx]=item;else presets.push(item);
   localStorage.setItem('turnadoPresets',JSON.stringify(presets));alert('Quiz saved on this device.');
 });
 $('soundToggle').checked=localStorage.getItem('turnadoSoundEffects')!=='off';
 $('soundToggle').addEventListener('change',e=>localStorage.setItem('turnadoSoundEffects',e.target.checked?'on':'off'));
 ['optionsSection','importSection','editSection','playPanel','fileSection','quizChoiceDialog','headerHomeButton'].forEach(hide);show('homeScreen');
})();



if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("./service-worker.js").catch(function (err) {
      console.warn("Turnado offline support could not be registered:", err);
    });
  });
}
