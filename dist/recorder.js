import {icon} from './icons.js';
import {saveRecording} from './recording-store.js';

export const elapsedLabel=ms=>{
  const seconds=Math.floor(Math.max(0,ms)/1000);
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
};
function microphoneMessage(error) {
  if(error?.name==='NotAllowedError'||error?.name==='SecurityError') return 'Allow microphone access for this website in your browser, then try again.';
  if(error?.name==='NotFoundError') return 'Connect a microphone, then try again.';
  if(error?.name==='NotReadableError') return 'Close any other app using the microphone, then try again.';
  return 'The microphone could not start. Check the microphone connection and try again.';
}
function createRecorder(stream) {
  const supported=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'];
  const mimeType=supported.find(type=>MediaRecorder.isTypeSupported?.(type));
  return mimeType ? new MediaRecorder(stream,{mimeType}) : new MediaRecorder(stream);
}
const release=stream=>stream?.getTracks().forEach(track=>track.stop());

export function attachRecorder({snapshot,onSaved,onBusy}) {
  const byId=id=>document.getElementById(id);
  const main=byId('record-button'),status=byId('record-status'),bar=byId('recorder-bar');
  const timer=byId('record-timer'),review=byId('record-review'),player=byId('draft-audio');
  const save=byId('save-recording'),discard=byId('discard-recording'),download=byId('download-recording');
  let active=null,draft=null,url=null,saving=false,interval;
  function message(text) {status.textContent=text;status.hidden=!text;}
  function update() {
    const phase=active?.phase;
    const recording=phase==='live',waiting=phase==='permission',finishing=phase==='stopping';
    const label=recording?'Stop recording':waiting?'Cancel request':finishing?'Finishing…':draft?'Record again':'Record my report';
    main.innerHTML=icon(recording?'stop':waiting?'x':'mic');
    main.append(document.createTextNode(label));
    main.disabled=saving||finishing;
    main.classList.toggle('on-air',recording);
    bar.classList.toggle('is-live',recording);
    timer.hidden=!recording;
    review.hidden=!draft||Boolean(active);
    save.disabled=discard.disabled=saving;
    onBusy(Boolean(active)||saving);
  }
  function clearDraft() {
    player.pause();player.removeAttribute('src');player.load();
    if(url) URL.revokeObjectURL(url);
    url=null;draft=null;download.removeAttribute('href');download.hidden=true;
  }
  function stop() {
    const take=active;
    if(!take) return;
    if(take.phase==='permission') {
      active=null;message(draft?'Your previous take is ready to play.':'');update();return;
    }
    if(take.phase!=='live') return;
    take.phase='stopping';
    const board=snapshot();
    if(board.day===take.startBoard.day) take.items=board.items;
    take.duration=performance.now()-take.startTime;
    clearInterval(interval);
    if(take.recorder.state!=='inactive') take.recorder.stop();
    release(take.stream);
    message('Preparing your recording…');update();
  }
  async function start() {
    if(active||saving) return;
    if(!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder==='undefined') {
      message('Open the secure website in a browser with microphone recording support.');return;
    }
    const take={phase:'permission',startBoard:snapshot(),chunks:[]};
    active=take;player.pause();message('Allow microphone access when your browser asks.');update();
    try {
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(active!==take) {release(stream);return;}
      take.stream=stream;
      const recorder=createRecorder(stream);
      take.recorder=recorder;
      recorder.ondataavailable=e=>{if(e.data.size) take.chunks.push(e.data);};
      recorder.onerror=()=>{take.interrupted=true;stop();};
      recorder.onstop=()=>{
        release(stream);
        if(active!==take) return;
        clearInterval(interval);
        active=null;
        const blob=new Blob(take.chunks,{type:recorder.mimeType||take.chunks[0]?.type||'audio/webm'});
        if(blob.size) {
          clearDraft();
          const board=snapshot();
          const items=take.items||(board.day===take.startBoard.day?board.items:take.startBoard.items);
          draft={blob,meta:{id:crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''),day:take.startBoard.day,startedAt:take.startedAt,duration:take.duration??(performance.now()-take.startTime),items}};
          url=URL.createObjectURL(blob);player.src=url;
          message(take.interrupted?'Recording stopped. Listen to the part you recorded.':'Listen to your report, then save it or record again.');
        } else message('No sound was recorded. Please try again.');
        update();
      };
      for(const track of stream.getAudioTracks()) track.addEventListener('ended',()=>{if(active===take&&take.phase==='live'){take.interrupted=true;stop();}},{once:true});
      take.startTime=performance.now();take.startedAt=Date.now();
      recorder.start(1000);take.phase='live';timer.textContent='0:00';
      interval=setInterval(()=>{timer.textContent=elapsedLabel(performance.now()-take.startTime);},250);
      message('You’re on air! Tell us the weather on your map.');update();
    } catch(error) {
      release(take.stream);
      if(active!==take) return;
      active=null;message(microphoneMessage(error));update();
    }
  }
  main.onclick=()=>{if(active) stop();else start();};
  discard.onclick=()=>{if(saving) return;clearDraft();message('');update();main.focus();};
  save.onclick=async()=>{
    if(!draft||active||saving) return;
    saving=true;update();
    try {
      await saveRecording(draft.meta,draft.blob);
      clearDraft();message('Saved to your report journal. The next reporter is ready to start.');onSaved();
    } catch {
      message('This device could not save the recording. Try again or download your audio.');
      download.href=url;
      const ext=draft.blob.type.includes('mp4')?'m4a':draft.blob.type.includes('ogg')?'ogg':'webm';
      download.download='weather-report-'+draft.meta.day+'.'+ext;download.hidden=false;
    } finally { saving=false;update(); }
  };
  window.addEventListener('pagehide',()=>{
    if(active?.phase==='permission') {active=null;update();}
    else stop();
    player.pause();
  });
  update();
  return {endDay:stop};
}
