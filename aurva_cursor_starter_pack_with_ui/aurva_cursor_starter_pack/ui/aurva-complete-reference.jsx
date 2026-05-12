import { useState, useRef, useEffect } from "react";

// ── Screens ───────────────────────────────────────────
const S = { ONBOARD:"onboard", HOME:"home", MEETING:"meeting", SEARCH:"search", PEOPLE:"people", TASKS:"tasks", DASHBOARD:"dashboard", REMINDERS:"reminders", HISTORY:"history", SETTINGS:"settings" };

// ── Mock Data ─────────────────────────────────────────
const initMessages = [
  { id:1, from:"user", text:"Summarize my last meeting with Prof. David.", time:"09:41" },
  { id:2, from:"ai", text:"Meeting with Prof. David — May 6 (42 min)\n\n• Discussed thesis chapter 3 structure\n• Add cross-lingual validation (MODMA vs E-DAIC)\n• Action: Send revised outline by Friday\n• Next meeting: May 14 at 10am", time:"09:41" },
];
const initConvs = [
  { id:1, date:"Today, 09:38", title:"Meeting with Prof. David", speakers:2, summary:"Thesis chapter 3 structure, cross-lingual validation", duration:"42 min", starred:true, old:false, tags:["#thesis","#meeting"],
    transcript:[{speaker:"You",text:"Good morning Professor, thanks for making the time."},{speaker:"Prof. David",text:"Let's go through your chapter three draft."},{speaker:"You",text:"I'll send the revised outline by Friday."},{speaker:"Prof. David",text:"Good. Let's meet again next Wednesday at ten."}],
    notes:"• Thesis chapter 3 needs restructuring\n• Add cross-lingual validation (MODMA vs E-DAIC)\n• Action: Send revised outline by Friday\n• Next meeting: May 14, 10:00 AM" },
  { id:2, date:"Yesterday, 15:12", title:"Conversation with Sam", speakers:2, summary:"Conference planning, paper submission deadline", duration:"18 min", starred:false, old:false, tags:["#paper","#conference"],
    transcript:[{speaker:"You",text:"Did you check the ICASSP submission deadline?"},{speaker:"Sam",text:"Yes, it's June 15th. We need to hurry."}],
    notes:"• ICASSP deadline: June 15th\n• Plan review session Monday" },
  { id:3, date:"May 5, 11:00", title:"Personal note", speakers:1, summary:"Buy soap, call dentist, review MODMA", duration:"2 min", starred:false, old:false, tags:["#personal"],
    transcript:[{speaker:"You",text:"Buy soap, call dentist Thursday, review MODMA preprocessing."}],
    notes:"• Buy soap\n• Call dentist\n• Review MODMA preprocessing" },
  { id:4, date:"Apr 10, 10:15", title:"Call with Musyyab", speakers:2, summary:"KTU collaboration, acoustic biomarkers paper", duration:"25 min", starred:false, old:true, tags:["#paper","#collaboration"],
    transcript:[{speaker:"Musyyab",text:"The introduction needs stronger motivation."},{speaker:"You",text:"Agreed. I'll add more clinical context."}],
    notes:"• Strengthen introduction\n• Add clinical context\n• Target journal submission: end of April" },
];
const initReminders = [
  { id:1, title:"Take Medicine", category:"medicine", time:"08:00", days:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"], enabled:true, streak:12, completed:34 },
  { id:2, title:"Drink Water", category:"water", time:"12:00", days:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"], enabled:true, streak:5, completed:67 },
  { id:3, title:"Exercise", category:"exercise", time:"18:00", days:["Mon","Wed","Fri"], enabled:true, streak:3, completed:15 },
  { id:4, title:"Lunch", category:"meals", time:"13:00", days:["Mon","Tue","Wed","Thu","Fri"], enabled:false, streak:0, completed:8 },
];
const initTasks = [
  { id:1, title:"Send revised thesis outline", dueDate:"May 16", priority:"high", source:"Prof. David", done:false, context:"Prof. David suggested adding cross-lingual validation section" },
  { id:2, title:"Plan review session with Sam", dueDate:"May 13", priority:"medium", source:"Sam", done:false, context:"ICASSP paper deadline June 15" },
  { id:3, title:"Review Musyyab draft", dueDate:"May 14", priority:"high", source:"Musyyab", done:false, context:"Introduction needs stronger motivation" },
  { id:4, title:"Buy soap", dueDate:"Today", priority:"low", source:"Personal note", done:false, context:"Mentioned in personal note" },
];
const initPeople = [
  { id:1, name:"Prof. David", role:"Thesis Supervisor", lastSeen:"Today", interactions:12, topics:["Thesis","Signal Processing","Cross-lingual"], sentiment:"positive", nextAction:"Send revised outline" },
  { id:2, name:"Sam", role:"Colleague", lastSeen:"Yesterday", interactions:7, topics:["Conference","Paper","ICASSP"], sentiment:"neutral", nextAction:"Plan review session" },
  { id:3, name:"Musyyab", role:"Collaborator", lastSeen:"Apr 10", interactions:4, topics:["Biomarkers","Paper","KTU"], sentiment:"positive", nextAction:"Review revised draft" },
];
const dashData = { conversations:8, meetings:3, tasksDone:5, tasksTotal:12, hours:12.5, topPeople:[{name:"Prof. David",n:12},{name:"Sam",n:7},{name:"Musyyab",n:4}], topTopics:[{t:"Thesis",n:34},{t:"Signal Processing",n:18},{t:"Paper",n:15}], sentiment:{pos:65,neu:25,neg:10} };

// ── Icons ─────────────────────────────────────────────
const Ico = ({d,size=20}) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
const MenuIco = ({size=20}) => <Ico size={size} d={<><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></>}/>;
const MicIco = ({size=20}) => <Ico size={size} d={<><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="8" y1="22" x2="16" y2="22"/></>}/>;
const SendIco = ({size=18}) => <Ico size={size} d={<><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></>}/>;
const BackIco = ({size=20}) => <Ico size={size} d={<polyline points="15 18 9 12 15 6"/>}/>;
const SearchIco = ({size=20}) => <Ico size={size} d={<><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></>}/>;
const VideoIco = ({size=20}) => <Ico size={size} d={<><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></>}/>;
const UserIco = ({size=20}) => <Ico size={size} d={<><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>}/>;
const CheckIco = ({size=20}) => <Ico size={size} d={<><polyline points="20 6 9 17 4 12"/></>}/>;
const ChartIco = ({size=20}) => <Ico size={size} d={<><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></>}/>;
const BellIco = ({size=20}) => <Ico size={size} d={<><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></>}/>;
const ClockIco = ({size=20}) => <Ico size={size} d={<><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></>}/>;
const GearIco = ({size=20}) => <Ico size={size} d={<><circle cx="12" cy="12" r="3"/><path d="M12 1v6m0 6v6M4.22 4.22l4.24 4.24m5.08 5.08l4.24 4.24M1 12h6m6 0h6M4.22 19.78l4.24-4.24m5.08-5.08l4.24-4.24"/></>}/>;
const StarIco = ({size=20,filled}) => <Ico size={size} d={<><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill={filled?"currentColor":"none"}/></>}/>;
const TrashIco = ({size=15}) => <Ico size={size} d={<><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></>}/>;
const PlayIco = ({size=18}) => <Ico size={size} d={<><polygon points="5 3 19 12 5 21 5 3"/></>}/>;
const FireIco = ({size=14}) => <Ico size={size} d={<><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1-1-3-3-5-2 2-3 4-3 5a2.5 2.5 0 0 0 2.5 2.5z"/></>}/>;
const PlusIco = ({size=20}) => <Ico size={size} d={<><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>}/>;
const TagIco = ({size=16}) => <Ico size={size} d={<><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></>}/>;
const ChevR = ({size=16}) => <Ico size={size} d={<polyline points="9 18 15 12 9 6"/>}/>;
const LogoutIco = ({size=20}) => <Ico size={size} d={<><path d="M8 16H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><polyline points="15 16 19 12 15 8"/><line x1="9" y1="12" x2="19" y2="12"/></>}/>;
const ShieldIco = ({size=20}) => <Ico size={size} d={<><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></>}/>;
const ZapIco = ({size=20}) => <Ico size={size} d={<><polyline points="13 2 3 14 12 14 3 22 13 10 4 10 13 2"/></>}/>;

// ── Shared Components ─────────────────────────────────
const Toggle = ({value,onChange}) => (
  <div onClick={onChange} style={{width:44,height:24,borderRadius:12,background:value?"#111":"#e5e5e5",cursor:"pointer",position:"relative",transition:"background 0.2s",flexShrink:0}}>
    <div style={{position:"absolute",top:2,left:value?22:2,width:20,height:20,borderRadius:"50%",background:"#fff",transition:"left 0.2s",boxShadow:"0 1px 3px rgba(0,0,0,0.2)"}}/>
  </div>
);

const TopBar = ({title,sub,onMenu,right,onBack}) => (
  <div style={{padding:"12px 20px",borderBottom:"1px solid #f0f0f0",background:"#fff",display:"flex",alignItems:"center",gap:10,flexShrink:0}}>
    {onBack ? <button onClick={onBack} style={{background:"none",border:"none",cursor:"pointer",color:"#111",padding:4,display:"flex"}}><BackIco/></button> : null}
    <div style={{flex:1,minWidth:0}}>
      <div style={{fontSize:17,fontWeight:600,color:"#111",letterSpacing:"-0.3px"}}>{title}</div>
      {sub && <div style={{fontSize:11,color:"#999",marginTop:1}}>{sub}</div>}
    </div>
    {right}
    {onMenu && <button onClick={onMenu} style={{background:"none",border:"none",cursor:"pointer",color:"#111",padding:4,display:"flex"}}><MenuIco size={24}/></button>}
  </div>
);

const EmptyState = ({icon:Icon,title,sub}) => (
  <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"40px 20px",gap:10,textAlign:"center"}}>
    <div style={{color:"#ddd"}}><Icon size={40}/></div>
    <div style={{fontSize:15,fontWeight:500,color:"#bbb"}}>{title}</div>
    <div style={{fontSize:13,color:"#ccc"}}>{sub}</div>
  </div>
);

const Typing = () => (
  <div style={{display:"flex",gap:4,padding:"10px 14px",background:"#f5f5f5",borderRadius:"18px 18px 18px 4px",width:"fit-content"}}>
    {[0,1,2].map(i=><div key={i} style={{width:6,height:6,borderRadius:"50%",background:"#bbb",animation:`bounce 1s ${i*0.2}s infinite`}}/>)}
  </div>
);

// ── Side Menu ─────────────────────────────────────────
function SideMenu({isOpen,onClose,screen,setScreen,onSettings}) {
  const items = [
    {id:S.HOME,label:"Home",Icon:MicIco},
    {id:S.MEETING,label:"Meeting Mode",Icon:VideoIco},
    {id:S.SEARCH,label:"Search",Icon:SearchIco},
    {id:S.HISTORY,label:"History",Icon:ClockIco},
    {id:S.PEOPLE,label:"People",Icon:UserIco},
    {id:S.TASKS,label:"Tasks",Icon:CheckIco},
    {id:S.REMINDERS,label:"Reminders",Icon:BellIco},
    {id:S.DASHBOARD,label:"Dashboard",Icon:ChartIco},
  ];
  return (
    <>
      {isOpen&&<div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.4)",zIndex:998}}/>}
      <div style={{position:"fixed",left:0,top:0,bottom:0,width:275,background:"#fff",zIndex:999,transform:isOpen?"translateX(0)":"translateX(-100%)",transition:"transform 0.3s ease",display:"flex",flexDirection:"column",boxShadow:isOpen?"2px 0 16px rgba(0,0,0,0.12)":"none"}}>
        <div style={{padding:"24px 20px 16px",borderBottom:"1px solid #f0f0f0"}}>
          <div style={{fontSize:22,fontWeight:700,color:"#111",letterSpacing:"-0.5px"}}>Aurva</div>
          <div style={{fontSize:11,color:"#aaa",marginTop:2}}>Personal AI Assistant</div>
        </div>
        <div style={{flex:1,overflowY:"auto",padding:"6px 0"}}>
          {items.map(item=>(
            <button key={item.id} onClick={()=>{setScreen(item.id);onClose();}} style={{width:"100%",padding:"13px 20px",display:"flex",alignItems:"center",gap:12,background:screen===item.id?"#f5f5f5":"#fff",border:"none",cursor:"pointer",fontSize:14,color:screen===item.id?"#111":"#666",fontWeight:screen===item.id?600:400,borderLeft:`3px solid ${screen===item.id?"#111":"transparent"}`,transition:"all 0.15s",fontFamily:"inherit"}}>
              <item.Icon size={19}/>{item.label}
            </button>
          ))}
        </div>
        <div style={{borderTop:"1px solid #f0f0f0",padding:"14px 20px",display:"flex",alignItems:"center",gap:12}}>
          <div style={{width:40,height:40,borderRadius:"50%",background:"#111",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontWeight:700,fontSize:15,flexShrink:0}}>K</div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:14,fontWeight:600,color:"#111"}}>Kaunas</div>
            <div style={{fontSize:11,color:"#999",marginTop:1}}>KTU Researcher</div>
          </div>
          <button onClick={onSettings} style={{background:"none",border:"none",cursor:"pointer",color:"#888",padding:4,display:"flex"}}><GearIco size={18}/></button>
        </div>
      </div>
    </>
  );
}

// ── Onboarding ────────────────────────────────────────
function Onboarding({onDone}) {
  const [step,setStep] = useState(0);
  const steps = [
    {title:"Welcome to Aurva",sub:"Your personal AI life assistant",body:"Aurva listens to your conversations, understands your life, and helps you stay organised — automatically.",cta:"Get Started"},
    {title:"Talk Naturally",sub:"Just speak",body:"Record meetings, capture personal notes, or just chat. Aurva transcribes everything and understands what matters.",cta:"Next"},
    {title:"Connects to Google",sub:"Your whole life in one place",body:"Calendar events, tasks, meeting notes — Aurva works with all your Google services automatically.",cta:"Next"},
    {title:"Smart Memory",sub:"Never forget anything",body:"Aurva builds a personal knowledge base from your conversations. Ask anything about your past interactions.",cta:"Let's Go"},
  ];
  const s = steps[step];
  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:"#fff",padding:"40px 28px 32px"}}>
      <div style={{display:"flex",gap:6,marginBottom:40}}>
        {steps.map((_,i)=><div key={i} style={{flex:1,height:3,borderRadius:2,background:i<=step?"#111":"#eee",transition:"background 0.3s"}}/>)}
      </div>
      <div style={{flex:1,display:"flex",flexDirection:"column",justifyContent:"center"}}>
        <div style={{width:60,height:60,borderRadius:16,background:"#111",display:"flex",alignItems:"center",justifyContent:"center",marginBottom:32}}>
          <MicIco size={28} />
        </div>
        <div style={{fontSize:24,fontWeight:700,color:"#111",letterSpacing:"-0.5px",marginBottom:10}}>{s.title}</div>
        <div style={{fontSize:13,color:"#999",marginBottom:16,fontWeight:500}}>{s.sub}</div>
        <div style={{fontSize:15,color:"#555",lineHeight:1.7}}>{s.body}</div>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        {step===1&&<button style={{padding:"14px",background:"#f5f5f5",color:"#111",border:"none",borderRadius:12,fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Connect Google Account</button>}
        <button onClick={()=>step<steps.length-1?setStep(step+1):onDone()} style={{padding:"14px",background:"#111",color:"#fff",border:"none",borderRadius:12,fontSize:15,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>{s.cta}</button>
        {step>0&&<button onClick={()=>setStep(step-1)} style={{padding:"10px",background:"none",color:"#aaa",border:"none",fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>Back</button>}
      </div>
    </div>
  );
}

// ── Home Screen ───────────────────────────────────────
function HomeScreen({onMenu}) {
  const [msgs,setMsgs] = useState(initMessages);
  const [input,setInput] = useState("");
  const [rec,setRec] = useState(false);
  const [recSecs,setRecSecs] = useState(0);
  const [typing,setTyping] = useState(false);
  const endRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(()=>{endRef.current?.scrollIntoView({behavior:"smooth"});},[msgs,typing]);
  useEffect(()=>{
    if(rec) timerRef.current=setInterval(()=>setRecSecs(s=>s+1),1000);
    else{clearInterval(timerRef.current);setRecSecs(0);}
    return()=>clearInterval(timerRef.current);
  },[rec]);

  const send = () => {
    if(!input.trim()) return;
    const t = new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
    setMsgs(p=>[...p,{id:Date.now(),from:"user",text:input,time:t}]);
    setInput(""); setTyping(true);
    setTimeout(()=>{setTyping(false);setMsgs(p=>[...p,{id:Date.now()+1,from:"ai",text:"Processing your request...",time:t}]);},1200);
  };

  const quickActions = [
    {label:"📅 Calendar","text":"Add to calendar"},
    {label:"✅ Task","text":"Create task"},
    {label:"📝 Notes","text":"Take notes"},
    {label:"🎙 Meeting","text":"Start meeting"},
  ];

  const fmt = s=>`${Math.floor(s/60).toString().padStart(2,"0")}:${(s%60).toString().padStart(2,"0")}`;

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:"#fff"}}>
      <TopBar title="Aurva" sub="online · gemini-2.0-flash" onMenu={onMenu} right={<div style={{width:8,height:8,borderRadius:"50%",background:"#22c55e"}}/>}/>
      <div style={{flex:1,overflowY:"auto",padding:"16px 16px 8px"}}>
        {msgs.map(msg=>(
          <div key={msg.id} style={{display:"flex",flexDirection:"column",alignItems:msg.from==="user"?"flex-end":"flex-start",marginBottom:12}}>
            {msg.from==="ai"&&<div style={{fontSize:10,color:"#aaa",marginBottom:3,marginLeft:2,fontWeight:500}}>AURVA</div>}
            <div style={{maxWidth:"82%",padding:"10px 14px",borderRadius:msg.from==="user"?"18px 18px 4px 18px":"18px 18px 18px 4px",background:msg.from==="user"?"#111":"#f5f5f5",color:msg.from==="user"?"#fff":"#111",fontSize:13.5,lineHeight:1.55,whiteSpace:"pre-wrap"}}>{msg.text}</div>
            <div style={{fontSize:10,color:"#ccc",marginTop:3}}>{msg.time}</div>
          </div>
        ))}
        {typing&&<div style={{marginBottom:12}}><div style={{fontSize:10,color:"#aaa",marginBottom:3,marginLeft:2,fontWeight:500}}>AURVA</div><Typing/></div>}
        <div ref={endRef}/>
      </div>

      {/* Smart suggestion banner */}
      <div style={{margin:"0 16px 8px",padding:"10px 14px",background:"#f9f9f9",borderRadius:10,border:"1px solid #efefef"}}>
        <div style={{fontSize:11,color:"#aaa",marginBottom:6,fontWeight:600}}>SUGGESTED ACTIONS</div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap",gap:6}}>
          {["Add meeting to calendar?","Create task: send outline?"].map((s,i)=>(
            <button key={i} style={{padding:"5px 10px",background:"#fff",border:"1px solid #e5e5e5",borderRadius:16,fontSize:11,color:"#555",cursor:"pointer",fontFamily:"inherit"}}>{s}</button>
          ))}
        </div>
      </div>

      {/* Quick actions */}
      <div style={{padding:"4px 12px 4px",display:"flex",gap:6,overflowX:"auto"}}>
        {quickActions.map((a,i)=>(
          <button key={i} onClick={()=>setInput(a.text)} style={{padding:"6px 12px",background:"#f5f5f5",border:"none",borderRadius:20,fontSize:12,color:"#555",cursor:"pointer",whiteSpace:"nowrap",fontFamily:"inherit"}}>{a.label}</button>
        ))}
      </div>

      {rec&&(
        <div style={{margin:"4px 16px",padding:"10px 14px",background:"#fef2f2",borderRadius:12,display:"flex",alignItems:"center",gap:8}}>
          <div style={{width:8,height:8,borderRadius:"50%",background:"#ef4444",animation:"pulse 1s infinite"}}/>
          <span style={{fontSize:13,color:"#ef4444",fontWeight:500}}>Recording {fmt(recSecs)}</span>
          <span style={{fontSize:11,color:"#f87171",marginLeft:"auto"}}>Release to transcribe</span>
        </div>
      )}
      <div style={{padding:"8px 12px 20px",borderTop:"1px solid #f0f0f0",display:"flex",alignItems:"center",gap:8}}>
        <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Ask anything..." style={{flex:1,padding:"11px 16px",borderRadius:24,border:"1px solid #e5e5e5",fontSize:14,outline:"none",background:"#fafafa",color:"#111"}}/>
        {input.trim()
          ?<button onClick={send} style={{width:40,height:40,borderRadius:"50%",background:"#111",border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff"}}><SendIco/></button>
          :<button onMouseDown={()=>setRec(true)} onMouseUp={()=>setRec(false)} onTouchStart={()=>setRec(true)} onTouchEnd={()=>setRec(false)} style={{width:40,height:40,borderRadius:"50%",background:rec?"#ef4444":"#111",border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",transition:"background 0.15s"}}><MicIco size={18}/></button>
        }
      </div>
    </div>
  );
}

// ── Meeting Screen ────────────────────────────────────
function MeetingScreen({onMenu}) {
  const [secs,setSecs] = useState(0);
  const [notes,setNotes] = useState("• Chapter 3 structure discussed\n• Add cross-lingual validation\n• Send outline by Friday");
  const [active,setActive] = useState(true);
  useEffect(()=>{const t=setInterval(()=>setSecs(s=>s+1),1000);return()=>clearInterval(t);},[]);
  const fmt=s=>`${Math.floor(s/3600).toString().padStart(2,"0")}:${Math.floor((s%3600)/60).toString().padStart(2,"0")}:${(s%60).toString().padStart(2,"0")}`;
  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:"#fff"}}>
      <TopBar title="Meeting Mode" sub={active?"● Recording":"Paused"} onMenu={onMenu}/>
      <div style={{flex:1,overflowY:"auto",padding:20}}>
        <div style={{background:"#f5f5f5",borderRadius:14,padding:20,marginBottom:16,textAlign:"center"}}>
          <div style={{fontSize:12,color:"#999",marginBottom:6}}>Meeting with</div>
          <div style={{fontSize:22,fontWeight:700,color:"#111",marginBottom:16}}>Prof. David</div>
          <div style={{fontSize:36,fontWeight:700,color:active?"#22c55e":"#aaa",fontFamily:"monospace",marginBottom:12}}>{fmt(secs)}</div>
          <div style={{fontSize:12,color:"#999",marginBottom:16}}>Attendees: You, Prof. David</div>
          <div style={{display:"flex",gap:8,justifyContent:"center"}}>
            <button onClick={()=>setActive(v=>!v)} style={{padding:"8px 20px",background:active?"#fff":"#111",color:active?"#111":"#fff",border:"1.5px solid #111",borderRadius:8,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>{active?"Pause":"Resume"}</button>
            <button style={{padding:"8px 20px",background:"#ef4444",color:"#fff",border:"none",borderRadius:8,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>End</button>
          </div>
        </div>

        <div style={{marginBottom:16}}>
          <div style={{fontSize:11,color:"#aaa",fontWeight:600,marginBottom:8,textTransform:"uppercase"}}>Live Transcript</div>
          <div style={{background:"#fafafa",borderRadius:10,padding:12,display:"flex",flexDirection:"column",gap:8}}>
            {[{s:"Prof. David",t:"Let's go through your chapter three draft."},{s:"You",t:"I think the methodology section needs work."}].map((l,i)=>(
              <div key={i} style={{display:"flex",flexDirection:"column",alignItems:l.s==="You"?"flex-end":"flex-start"}}>
                <div style={{fontSize:9,color:"#bbb",marginBottom:2,fontWeight:600}}>{l.s.toUpperCase()}</div>
                <div style={{maxWidth:"85%",padding:"8px 12px",borderRadius:l.s==="You"?"14px 14px 4px 14px":"14px 14px 14px 4px",background:l.s==="You"?"#111":"#ececec",color:l.s==="You"?"#fff":"#111",fontSize:13}}>{l.t}</div>
              </div>
            ))}
            <div style={{display:"flex",gap:4,padding:"8px 12px"}}>{[0,1,2].map(i=><div key={i} style={{width:6,height:6,borderRadius:"50%",background:"#bbb",animation:`bounce 1s ${i*0.2}s infinite`}}/>)}</div>
          </div>
        </div>

        <div>
          <div style={{fontSize:11,color:"#aaa",fontWeight:600,marginBottom:8,textTransform:"uppercase"}}>Auto-Generated Notes</div>
          <textarea value={notes} onChange={e=>setNotes(e.target.value)} style={{width:"100%",background:"#fafafa",borderRadius:10,padding:12,fontSize:13,color:"#555",lineHeight:1.6,border:"1px solid #eee",outline:"none",fontFamily:"inherit",resize:"none",minHeight:90}}/>
        </div>

        <div style={{display:"flex",gap:8,marginTop:12}}>
          <button style={{flex:1,padding:12,background:"#111",color:"#fff",border:"none",borderRadius:8,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Save Notes</button>
          <button style={{flex:1,padding:12,background:"#f5f5f5",color:"#111",border:"none",borderRadius:8,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Export PDF</button>
        </div>
      </div>
    </div>
  );
}

// ── Search Screen ─────────────────────────────────────
function SearchScreen({onMenu}) {
  const [q,setQ] = useState("");
  const [filter,setFilter] = useState("all");
  const results = initConvs.filter(c=>!q||c.title.toLowerCase().includes(q.toLowerCase())||c.summary.toLowerCase().includes(q.toLowerCase()));
  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:"#fff"}}>
      <TopBar title="Search" onMenu={onMenu}/>
      <div style={{padding:"12px 16px",borderBottom:"1px solid #f0f0f0"}}>
        <div style={{display:"flex",alignItems:"center",gap:8,background:"#f5f5f5",borderRadius:24,padding:"10px 14px"}}>
          <SearchIco size={18}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search conversations, people, topics..." style={{flex:1,background:"none",border:"none",fontSize:14,outline:"none",color:"#111"}}/>
        </div>
      </div>
      <div style={{padding:"8px 16px",display:"flex",gap:6,overflowX:"auto",borderBottom:"1px solid #f0f0f0"}}>
        {["all","#thesis","#meeting","#paper","#personal"].map(f=>(
          <button key={f} onClick={()=>setFilter(f)} style={{padding:"5px 12px",background:filter===f?"#111":"#f5f5f5",color:filter===f?"#fff":"#666",border:"none",borderRadius:16,fontSize:12,cursor:"pointer",whiteSpace:"nowrap",fontFamily:"inherit"}}>{f}</button>
        ))}
      </div>
      <div style={{flex:1,overflowY:"auto"}}>
        {results.length===0?<EmptyState icon={SearchIco} title="No results" sub="Try different keywords"/>:results.map(r=>(
          <div key={r.id} style={{padding:"14px 20px",borderBottom:"1px solid #f7f7f7",cursor:"pointer"}} onMouseEnter={e=>e.currentTarget.style.background="#fafafa"} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
              <div style={{fontSize:14,fontWeight:500,color:"#111"}}>{r.title}</div>
              {r.starred&&<StarIco size={14} filled/>}
            </div>
            <div style={{fontSize:12,color:"#999",marginBottom:4}}>{r.summary}</div>
            <div style={{display:"flex",gap:6,alignItems:"center"}}>
              <div style={{fontSize:11,color:"#bbb"}}>{r.date}</div>
              {r.tags.map(t=><div key={t} style={{fontSize:10,color:"#888",background:"#f0f0f0",padding:"2px 6px",borderRadius:4}}>{t}</div>)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── History Screen ────────────────────────────────────
function HistoryScreen({onMenu}) {
  const [tab,setTab] = useState("conversations");
  const [convs,setConvs] = useState(initConvs);
  const [selected,setSelected] = useState(null);
  const [reviewMode,setReviewMode] = useState(false);
  const [toDelete,setToDelete] = useState(new Set());
  const [selDate,setSelDate] = useState(null);
  const calRef = useRef(null);

  // Build 30-day calendar
  const today = new Date(2026,4,12); // May 12 2026
  const days = Array.from({length:30},(_,i)=>{
    const d = new Date(today); d.setDate(today.getDate()-14+i);
    return d;
  });

  // Map of day-label -> event count
  const dayLabels = {
    "May 12":2, "May 11":1, "May 10":0, "May 9":0,
    "May 8":1, "May 7":0, "May 6":3, "May 5":1,
    "May 4":2, "May 3":0, "Apr 10":1
  };

  const fmt = d => `${d.toLocaleString("en",{month:"short"})} ${d.getDate()}`;
  const isToday = d => d.getDate()===today.getDate()&&d.getMonth()===today.getMonth();

  const old = convs.filter(c=>c.old);

  // Calendar-filtered events for selected date
  const calendarDayEvents = selDate ? [
    ...convs.filter(c=>c.date.includes(selDate)),
    ...(selDate==="May 12"?[{type:"reminder",title:"Take Medicine",time:"08:00"},{type:"reminder",title:"Exercise",time:"18:00"}]:[]),
    ...(selDate==="May 12"?[{type:"task",title:"Send revised thesis outline",due:"May 16"}]:[]),
    ...(selDate==="May 6"?[{type:"meeting",title:"Meeting with Prof. David",time:"10:00",duration:"42 min"}]:[]),
  ] : [];

  if(selected) return <ConvDetail conv={selected} onBack={()=>setSelected(null)} onDelete={id=>{setConvs(p=>p.filter(c=>c.id!==id));setSelected(null);}} onStar={id=>setConvs(p=>p.map(c=>c.id===id?{...c,starred:!c.starred}:c))}/>;

  if(reviewMode) return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:"#fff"}}>
      <TopBar title="Old Conversations" sub={`${old.length} items older than 30 days`} onBack={()=>{setReviewMode(false);setToDelete(new Set());}}
        right={toDelete.size>0&&<button onClick={()=>{toDelete.forEach(id=>setConvs(p=>p.filter(c=>c.id!==id)));setToDelete(new Set());setReviewMode(false);}} style={{padding:"5px 12px",background:"#ef4444",color:"#fff",border:"none",borderRadius:6,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Delete {toDelete.size}</button>}/>
      <div style={{padding:"8px 16px",background:"#fef9f2",borderBottom:"1px solid #f0f0f0"}}><div style={{fontSize:12,color:"#92400e"}}>Tick to mark for deletion · Tap to review</div></div>
      <div style={{flex:1,overflowY:"auto"}}>
        {old.map(c=>(
          <div key={c.id} style={{display:"flex",alignItems:"center",padding:"12px 16px",borderBottom:"1px solid #f7f7f7",gap:12,background:toDelete.has(c.id)?"#fef9f9":"#fff"}}>
            <div onClick={()=>setToDelete(p=>{const n=new Set(p);n.has(c.id)?n.delete(c.id):n.add(c.id);return n;})} style={{width:22,height:22,borderRadius:6,border:`1.5px solid ${toDelete.has(c.id)?"#ef4444":"#ddd"}`,background:toDelete.has(c.id)?"#fee2e2":"#fff",cursor:"pointer",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center"}}>
              {toDelete.has(c.id)&&<div style={{width:10,height:10,borderRadius:2,background:"#ef4444"}}/>}
            </div>
            <div style={{flex:1,cursor:"pointer",minWidth:0}} onClick={()=>setSelected(c)}>
              <div style={{fontSize:14,fontWeight:500,color:toDelete.has(c.id)?"#ccc":"#111",textDecoration:toDelete.has(c.id)?"line-through":"none"}}>{c.title}</div>
              <div style={{fontSize:12,color:"#bbb",marginTop:2}}>{c.date} · {c.duration}</div>
            </div>
            <ChevR size={14}/>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:"#fff"}}>
      <TopBar title="History" onMenu={onMenu}/>

      {/* ── Calendar Strip ── */}
      <div style={{borderBottom:"1px solid #f0f0f0",paddingBottom:10,background:"#fff"}}>
        <div style={{fontSize:11,fontWeight:600,color:"#aaa",letterSpacing:"0.6px",padding:"10px 20px 6px",textTransform:"uppercase"}}>
          {selDate ? selDate : "May 2026"}
        </div>
        <div ref={calRef} style={{display:"flex",overflowX:"auto",padding:"0 16px",gap:6,scrollbarWidth:"none"}}>
          {days.map((d,i)=>{
            const label = fmt(d);
            const count = dayLabels[label]||0;
            const isSel = selDate===label;
            const isTod = isToday(d);
            return (
              <button key={i} onClick={()=>setSelDate(isSel?null:label)} style={{
                display:"flex",flexDirection:"column",alignItems:"center",gap:4,
                padding:"8px 6px",minWidth:42,borderRadius:10,border:"none",cursor:"pointer",
                background:isSel?"#111":isTod?"#f5f5f5":"transparent",
                transition:"background 0.15s",flexShrink:0,fontFamily:"inherit"
              }}>
                <div style={{fontSize:10,color:isSel?"#fff":isTod?"#111":"#aaa",fontWeight:600,textTransform:"uppercase"}}>
                  {d.toLocaleString("en",{weekday:"short"}).slice(0,2)}
                </div>
                <div style={{fontSize:15,fontWeight:isTod||isSel?700:400,color:isSel?"#fff":"#111"}}>
                  {d.getDate()}
                </div>
                <div style={{
                  width:5,height:5,borderRadius:"50%",
                  background:count>0?(isSel?"#fff":"#111"):"transparent",
                  opacity:count>0?1:0
                }}/>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Day Detail Panel (when date selected) ── */}
      {selDate&&(
        <div style={{background:"#fafafa",borderBottom:"1px solid #f0f0f0",padding:"12px 16px",maxHeight:180,overflowY:"auto"}}>
          <div style={{fontSize:12,fontWeight:600,color:"#aaa",marginBottom:8,textTransform:"uppercase"}}>
            {selDate} — {calendarDayEvents.length} events
          </div>
          {calendarDayEvents.length===0?(
            <div style={{fontSize:13,color:"#ccc",textAlign:"center",padding:"8px 0"}}>No activity on this day</div>
          ):calendarDayEvents.map((ev,i)=>{
            const typeColor = ev.type==="meeting"?"#3b82f6":ev.type==="reminder"?"#f59e0b":ev.type==="task"?"#22c55e":"#aaa";
            const typeLabel = ev.type||"conversation";
            return (
              <div key={i} onClick={()=>ev.transcript&&setSelected(ev)} style={{
                display:"flex",alignItems:"center",gap:10,padding:"8px 10px",
                background:"#fff",borderRadius:8,marginBottom:6,
                cursor:ev.transcript?"pointer":"default",
                border:"1px solid #f0f0f0"
              }}>
                <div style={{width:3,height:32,background:typeColor,borderRadius:2,flexShrink:0}}/>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:13,fontWeight:500,color:"#111"}}>{ev.title}</div>
                  <div style={{fontSize:11,color:"#aaa",marginTop:1}}>
                    {ev.time||ev.due||""}{ev.duration?` · ${ev.duration}`:""}
                  </div>
                </div>
                <div style={{fontSize:10,color:typeColor,fontWeight:600,textTransform:"uppercase",background:`${typeColor}18`,padding:"2px 6px",borderRadius:4,flexShrink:0}}>
                  {typeLabel}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Tabs ── */}
      <div style={{padding:"0 20px",borderBottom:"1px solid #f0f0f0",display:"flex",background:"#fff"}}>
        {["conversations","people"].map(t=>(
          <button key={t} onClick={()=>setTab(t)} style={{flex:1,padding:"10px 0",border:"none",background:"none",cursor:"pointer",fontSize:13,fontWeight:tab===t?600:400,color:tab===t?"#111":"#999",borderBottom:`2px solid ${tab===t?"#111":"transparent"}`,fontFamily:"inherit"}}>
            {t.charAt(0).toUpperCase()+t.slice(1)}
          </button>
        ))}
      </div>

      {/* ── Content ── */}
      <div style={{flex:1,overflowY:"auto"}}>
        {tab==="conversations"&&(
          <>
            {convs.filter(c=>!c.old).filter(c=>!selDate||c.date.includes(selDate)).map(c=>(
              <div key={c.id} onClick={()=>setSelected(c)} style={{padding:"14px 20px",borderBottom:"1px solid #f7f7f7",cursor:"pointer"}} onMouseEnter={e=>e.currentTarget.style.background="#fafafa"} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                  <div style={{flex:1}}>
                    <div style={{fontSize:14,fontWeight:500,color:"#111",display:"flex",alignItems:"center",gap:6}}>{c.title}{c.starred&&<StarIco size={12} filled/>}</div>
                    <div style={{fontSize:12,color:"#999",marginTop:2}}>{c.summary}</div>
                    <div style={{display:"flex",gap:4,marginTop:4}}>
                      {c.tags.map(t=><div key={t} style={{fontSize:10,color:"#888",background:"#f0f0f0",padding:"1px 6px",borderRadius:4}}>{t}</div>)}
                    </div>
                  </div>
                  <div style={{textAlign:"right",marginLeft:12,flexShrink:0}}>
                    <div style={{fontSize:11,color:"#bbb"}}>{c.date}</div>
                    <div style={{fontSize:11,color:"#ccc",marginTop:2}}>{c.duration}</div>
                  </div>
                </div>
              </div>
            ))}
            {!selDate&&old.length>0&&(
              <div onClick={()=>setReviewMode(true)} style={{padding:"14px 20px",borderBottom:"1px solid #f7f7f7",cursor:"pointer",background:"#fef9f2"}} onMouseEnter={e=>e.currentTarget.style.background="#fef3e2"} onMouseLeave={e=>e.currentTarget.style.background="#fef9f2"}>
                <div style={{fontSize:14,fontWeight:500,color:"#92400e"}}>{old.length} old conversations</div>
                <div style={{fontSize:12,color:"#b45309",marginTop:2}}>Older than 30 days — tap to review or delete</div>
              </div>
            )}
            {selDate&&convs.filter(c=>c.date.includes(selDate)).length===0&&(
              <div style={{padding:"32px 20px",textAlign:"center",color:"#ccc",fontSize:13}}>No conversations on {selDate}</div>
            )}
          </>
        )}
        {tab==="people"&&initPeople.map(p=>(
          <div key={p.id} style={{padding:"14px 20px",borderBottom:"1px solid #f7f7f7",display:"flex",alignItems:"center",gap:12,cursor:"pointer"}} onMouseEnter={e=>e.currentTarget.style.background="#fafafa"} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
            <div style={{width:40,height:40,borderRadius:"50%",background:"#f0f0f0",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,fontWeight:600,color:"#555",flexShrink:0}}>{p.name[0]}</div>
            <div style={{flex:1}}>
              <div style={{fontSize:14,fontWeight:500,color:"#111"}}>{p.name}</div>
              <div style={{fontSize:12,color:"#999",marginTop:1}}>{p.role} · {p.interactions} conversations</div>
            </div>
            <div style={{fontSize:11,color:"#bbb"}}>{p.lastSeen}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Conversation Detail ───────────────────────────────
function ConvDetail({conv,onBack,onDelete,onStar}) {
  const [tab,setTab] = useState("transcript");
  const [confirmDel,setConfirmDel] = useState(false);
  const [playing,setPlaying] = useState(false);
  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:"#fff"}}>
      <TopBar title={conv.title} sub={`${conv.date} · ${conv.duration}`} onBack={onBack}
        right={
          <div style={{display:"flex",gap:4}}>
            <button onClick={()=>onStar(conv.id)} style={{background:"none",border:"none",cursor:"pointer",color:"#f59e0b",padding:4,display:"flex"}}><StarIco size={18} filled={conv.starred}/></button>
            <button onClick={()=>setConfirmDel(true)} style={{background:"none",border:"none",cursor:"pointer",color:"#ef4444",padding:4,display:"flex"}}><TrashIco/></button>
          </div>
        }/>
      {confirmDel&&(
        <div style={{margin:"10px 16px",padding:"12px 14px",background:"#fef2f2",borderRadius:10,display:"flex",alignItems:"center",gap:10}}>
          <div style={{flex:1,fontSize:13,color:"#ef4444"}}>Delete this conversation?</div>
          <button onClick={()=>{onDelete(conv.id);onBack();}} style={{padding:"5px 12px",background:"#ef4444",color:"#fff",border:"none",borderRadius:6,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Delete</button>
          <button onClick={()=>setConfirmDel(false)} style={{padding:"5px 12px",background:"#f0f0f0",color:"#555",border:"none",borderRadius:6,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Cancel</button>
        </div>
      )}
      {/* Audio player */}
      <div style={{margin:"8px 16px",padding:"10px 14px",background:"#f5f5f5",borderRadius:10,display:"flex",alignItems:"center",gap:10}}>
        <button onClick={()=>setPlaying(v=>!v)} style={{width:32,height:32,borderRadius:"50%",background:"#111",border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",flexShrink:0}}>{playing?"⏸":"▶"}</button>
        <div style={{flex:1,height:3,background:"#ddd",borderRadius:2,position:"relative"}}>
          <div style={{position:"absolute",left:0,top:0,bottom:0,width:"35%",background:"#111",borderRadius:2}}/>
        </div>
        <div style={{fontSize:11,color:"#999",flexShrink:0}}>0:15 / {conv.duration}</div>
        <select style={{border:"none",background:"none",fontSize:11,color:"#999",cursor:"pointer",fontFamily:"inherit"}}>
          <option>1x</option><option>1.5x</option><option>2x</option>
        </select>
      </div>
      <div style={{display:"flex",borderBottom:"1px solid #f0f0f0",flexShrink:0}}>
        {["transcript","notes"].map(t=>(
          <button key={t} onClick={()=>setTab(t)} style={{flex:1,padding:"10px 0",border:"none",background:"none",cursor:"pointer",fontSize:13,fontWeight:tab===t?600:400,color:tab===t?"#111":"#aaa",borderBottom:`2px solid ${tab===t?"#111":"transparent"}`,fontFamily:"inherit"}}>
            {t.charAt(0).toUpperCase()+t.slice(1)}
          </button>
        ))}
      </div>
      <div style={{flex:1,overflowY:"auto",padding:16}}>
        {tab==="transcript"&&(
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            {conv.transcript.map((l,i)=>(
              <div key={i} style={{display:"flex",flexDirection:"column",alignItems:l.speaker==="You"?"flex-end":"flex-start"}}>
                <div style={{fontSize:10,color:"#bbb",marginBottom:3,fontWeight:500}}>{l.speaker.toUpperCase()}</div>
                <div style={{maxWidth:"85%",padding:"10px 14px",borderRadius:l.speaker==="You"?"18px 18px 4px 18px":"18px 18px 18px 4px",background:l.speaker==="You"?"#111":"#f5f5f5",color:l.speaker==="You"?"#fff":"#111",fontSize:13.5,lineHeight:1.55}}>{l.text}</div>
              </div>
            ))}
          </div>
        )}
        {tab==="notes"&&(
          <div>
            <div style={{fontSize:11,color:"#aaa",marginBottom:12,fontWeight:500}}>AUTO-GENERATED NOTES</div>
            <div style={{fontSize:14,color:"#111",lineHeight:1.8,whiteSpace:"pre-wrap",marginBottom:20}}>{conv.notes}</div>
            <div style={{background:"#f8f8f8",borderRadius:10,padding:"12px 14px"}}>
              <div style={{fontSize:11,color:"#bbb",marginBottom:8,fontWeight:500}}>ACTIONS</div>
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {["Save to Google Docs","Add tasks to Google Tasks","Share transcript","Export as PDF"].map(a=>(
                  <button key={a} style={{padding:"9px 14px",background:"#fff",border:"1px solid #e8e8e8",borderRadius:8,fontSize:13,color:"#111",cursor:"pointer",textAlign:"left",fontFamily:"inherit"}}>{a}</button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── People Screen ─────────────────────────────────────
function PersonProfile({person, onBack}) {
  const [selConv, setSelConv] = useState(null);

  // Find ALL conversations involving this person
  const personConvs = initConvs.filter(c =>
    c.transcript.some(line => line.speaker !== "You" &&
      (person.name.split(" ").some(n => line.speaker.toLowerCase().includes(n.toLowerCase()))))
    || c.title.toLowerCase().includes(person.name.split(" ").slice(-1)[0].toLowerCase())
  );

  if(selConv) return <ConvDetail conv={selConv} onBack={()=>setSelConv(null)} onDelete={()=>setSelConv(null)} onStar={()=>{}}/>;

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:"#fff"}}>
      <TopBar title={person.name} sub={person.role} onBack={onBack}/>
      <div style={{flex:1,overflowY:"auto"}}>

        {/* Profile card */}
        <div style={{padding:16,background:"#fff",borderBottom:"1px solid #f0f0f0"}}>
          <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:16}}>
            <div style={{width:56,height:56,borderRadius:"50%",background:"#111",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,fontWeight:700,color:"#fff",flexShrink:0}}>{person.name[0]}</div>
            <div>
              <div style={{fontSize:17,fontWeight:700,color:"#111",letterSpacing:"-0.3px"}}>{person.name}</div>
              <div style={{fontSize:13,color:"#999",marginTop:2}}>{person.role}</div>
              <div style={{fontSize:12,color:"#bbb",marginTop:2}}>Last seen: {person.lastSeen}</div>
            </div>
          </div>

          {/* Stats row */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:14}}>
            {[
              {label:"Conversations", value:personConvs.length},
              {label:"Total logged", value:person.interactions},
              {label:"Sentiment", value:person.sentiment==="positive"?"😊":"😐"},
            ].map((s,i)=>(
              <div key={i} style={{padding:"10px 8px",background:"#f9f9f9",borderRadius:8,textAlign:"center"}}>
                <div style={{fontSize:18,fontWeight:700,color:"#111"}}>{s.value}</div>
                <div style={{fontSize:10,color:"#aaa",marginTop:2}}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Sentiment bar */}
          <div style={{display:"flex",gap:6,marginBottom:14}}>
            {["Positive","Neutral","Negative"].map((s,i)=>(
              <div key={i} style={{flex:1,padding:"7px 4px",background:i===0?"#dcfce7":i===1?"#f0f0f0":"#fee2e2",borderRadius:6,textAlign:"center",fontSize:10,fontWeight:600,color:i===0?"#16a34a":i===1?"#666":"#ef4444",border:person.sentiment==="positive"&&i===0?"2px solid #16a34a":person.sentiment==="neutral"&&i===1?"2px solid #aaa":"none"}}>{s}</div>
            ))}
          </div>

          {/* Topics */}
          <div style={{marginBottom:14}}>
            <div style={{fontSize:11,color:"#aaa",fontWeight:600,marginBottom:6,textTransform:"uppercase"}}>Topics Discussed</div>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              {person.topics.map((t,i)=><div key={i} style={{background:"#f0f0f0",borderRadius:20,padding:"5px 11px",fontSize:12,color:"#555"}}>{t}</div>)}
            </div>
          </div>

          {/* Next action */}
          <div style={{background:"#fef9f2",borderRadius:8,padding:"10px 12px",borderLeft:"3px solid #f59e0b"}}>
            <div style={{fontSize:10,color:"#aaa",fontWeight:600,marginBottom:3,textTransform:"uppercase"}}>Next Action</div>
            <div style={{fontSize:13,color:"#555"}}>{person.nextAction}</div>
          </div>
        </div>

        {/* ALL Conversations */}
        <div>
          <div style={{fontSize:11,color:"#aaa",fontWeight:600,padding:"12px 20px 6px",textTransform:"uppercase",background:"#f9f9f9",borderBottom:"1px solid #f0f0f0"}}>
            All Conversations ({personConvs.length})
          </div>
          {personConvs.length===0?(
            <div style={{padding:"32px 20px",textAlign:"center",color:"#ccc",fontSize:13}}>No conversations found with {person.name}</div>
          ):personConvs.map(c=>(
            <div key={c.id} onClick={()=>setSelConv(c)} style={{padding:"14px 20px",borderBottom:"1px solid #f7f7f7",cursor:"pointer"}} onMouseEnter={e=>e.currentTarget.style.background="#fafafa"} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:14,fontWeight:500,color:"#111",display:"flex",alignItems:"center",gap:6}}>
                    {c.title} {c.starred&&<StarIco size={12} filled/>}
                  </div>
                  <div style={{fontSize:12,color:"#999",marginTop:2}}>{c.summary}</div>
                  <div style={{display:"flex",gap:4,marginTop:5,flexWrap:"wrap"}}>
                    {c.tags.map(t=><div key={t} style={{fontSize:10,color:"#888",background:"#f0f0f0",padding:"1px 6px",borderRadius:4}}>{t}</div>)}
                  </div>
                </div>
                <div style={{textAlign:"right",marginLeft:12,flexShrink:0}}>
                  <div style={{fontSize:11,color:"#bbb"}}>{c.date}</div>
                  <div style={{fontSize:11,color:"#ccc",marginTop:2}}>{c.duration}</div>
                  <div style={{fontSize:10,color:"#ddd",marginTop:2}}>{c.speakers} speakers</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PeopleScreen({onMenu}) {
  const [sel,setSel] = useState(null);

  if(sel) {
    const p = initPeople.find(x=>x.id===sel);
    return <PersonProfile person={p} onBack={()=>setSel(null)}/>;
  }

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:"#fff"}}>
      <TopBar title="People" sub={`${initPeople.length} contacts`} onMenu={onMenu}/>
      <div style={{flex:1,overflowY:"auto"}}>
        {initPeople.map(p=>(
          <div key={p.id} onClick={()=>setSel(p.id)} style={{padding:"14px 20px",borderBottom:"1px solid #f7f7f7",display:"flex",alignItems:"center",gap:12,cursor:"pointer"}} onMouseEnter={e=>e.currentTarget.style.background="#fafafa"} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
            <div style={{width:42,height:42,borderRadius:"50%",background:"#f0f0f0",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,fontWeight:600,color:"#555",flexShrink:0}}>{p.name[0]}</div>
            <div style={{flex:1}}>
              <div style={{fontSize:14,fontWeight:500,color:"#111"}}>{p.name}</div>
              <div style={{fontSize:12,color:"#999",marginTop:1}}>{p.role} · {p.interactions} conversations</div>
            </div>
            <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4}}>
              <div style={{fontSize:11,color:"#bbb"}}>{p.lastSeen}</div>
              <div style={{width:8,height:8,borderRadius:"50%",background:p.sentiment==="positive"?"#22c55e":"#aaa"}}/>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Tasks Screen ──────────────────────────────────────
function TasksScreen({onMenu}) {
  const [tasks,setTasks] = useState(initTasks);
  const [filter,setFilter] = useState("all");
  const filtered = tasks.filter(t=>filter==="all"?true:filter==="pending"?!t.done:t.done);
  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:"#fff"}}>
      <TopBar title="Tasks" sub={`${tasks.filter(t=>!t.done).length} pending`} onMenu={onMenu}/>
      <div style={{padding:"8px 16px",display:"flex",gap:6,borderBottom:"1px solid #f0f0f0"}}>
        {["all","pending","done"].map(f=>(
          <button key={f} onClick={()=>setFilter(f)} style={{padding:"5px 12px",background:filter===f?"#111":"#f5f5f5",color:filter===f?"#fff":"#666",border:"none",borderRadius:16,fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>{f.charAt(0).toUpperCase()+f.slice(1)}</button>
        ))}
      </div>
      <div style={{flex:1,overflowY:"auto"}}>
        {filtered.length===0?<EmptyState icon={CheckIco} title="No tasks" sub="Say 'add task...' to create one"/>:filtered.map(t=>(
          <div key={t.id} style={{padding:"14px 20px",borderBottom:"1px solid #f7f7f7",display:"flex",gap:12,alignItems:"flex-start",background:t.done?"#fafafa":"#fff"}} onMouseEnter={e=>e.currentTarget.style.background="#f9f9f9"} onMouseLeave={e=>e.currentTarget.style.background=t.done?"#fafafa":"#fff"}>
            <div onClick={()=>setTasks(p=>p.map(x=>x.id===t.id?{...x,done:!x.done}:x))} style={{width:22,height:22,borderRadius:6,border:`1.5px solid ${t.done?"#22c55e":"#ddd"}`,background:t.done?"#dcfce7":"#fff",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginTop:1,transition:"all 0.15s"}}>
              {t.done&&<div style={{color:"#16a34a",fontSize:12,fontWeight:700}}>✓</div>}
            </div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:14,fontWeight:500,color:t.done?"#aaa":"#111",textDecoration:t.done?"line-through":"none"}}>{t.title}</div>
              <div style={{fontSize:11,color:"#bbb",marginTop:3}}>{t.context}</div>
              <div style={{fontSize:11,color:"#bbb",marginTop:2}}>From: {t.source} · Due: {t.dueDate}</div>
            </div>
            <div style={{fontSize:11,fontWeight:600,color:t.priority==="high"?"#ef4444":t.priority==="medium"?"#f59e0b":"#aaa",flexShrink:0}}>{t.priority}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Reminder Edit ─────────────────────────────────────
function ReminderEdit({reminder, onSave, onDelete, onBack}) {
  const [days,setDays] = useState(new Set(reminder.days));
  const [time,setTime] = useState(reminder.time);
  const [title,setTitle] = useState(reminder.title);
  const allDays=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:"#fff"}}>
      <TopBar title="Edit Reminder" onBack={onBack} right={<button onClick={()=>onSave({...reminder,title,time,days:Array.from(days)})} style={{padding:"6px 14px",background:"#111",color:"#fff",border:"none",borderRadius:6,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Save</button>}/>
      <div style={{flex:1,overflowY:"auto",padding:"20px 16px"}}>
        <div style={{marginBottom:18}}><div style={{fontSize:11,color:"#aaa",fontWeight:600,marginBottom:6}}>TITLE</div><input value={title} onChange={e=>setTitle(e.target.value)} style={{width:"100%",padding:"10px 12px",borderRadius:8,border:"1px solid #e5e5e5",fontSize:14,outline:"none",color:"#111",fontFamily:"inherit"}}/></div>
        <div style={{marginBottom:18}}><div style={{fontSize:11,color:"#aaa",fontWeight:600,marginBottom:6}}>TIME</div><input type="time" value={time} onChange={e=>setTime(e.target.value)} style={{width:"100%",padding:"10px 12px",borderRadius:8,border:"1px solid #e5e5e5",fontSize:14,outline:"none",color:"#111",fontFamily:"inherit"}}/></div>
        <div style={{marginBottom:18}}>
          <div style={{fontSize:11,color:"#aaa",fontWeight:600,marginBottom:8}}>REPEAT</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8}}>
            {allDays.map(d=>(
              <button key={d} onClick={()=>setDays(p=>{const n=new Set(p);n.has(d)?n.delete(d):n.add(d);return n;})} style={{padding:"10px 6px",borderRadius:8,border:`1.5px solid ${days.has(d)?"#111":"#e5e5e5"}`,background:days.has(d)?"#111":"#fff",color:days.has(d)?"#fff":"#111",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>{d}</button>
            ))}
          </div>
        </div>
        <div style={{background:"#f8f8f8",borderRadius:10,padding:"12px 14px",marginBottom:16}}>
          <div style={{fontSize:11,color:"#aaa",marginBottom:8,fontWeight:500}}>STATS</div>
          <div style={{display:"flex",justifyContent:"space-around",textAlign:"center"}}>
            <div><div style={{fontSize:20,fontWeight:700,color:"#111"}}>{reminder.completed}</div><div style={{fontSize:11,color:"#aaa"}}>Completed</div></div>
            <div><div style={{fontSize:20,fontWeight:700,color:"#f59e0b",display:"flex",alignItems:"center",gap:2}}><FireIco/>{reminder.streak}</div><div style={{fontSize:11,color:"#aaa"}}>Streak</div></div>
          </div>
        </div>
        <button onClick={()=>onDelete(reminder.id)} style={{width:"100%",padding:12,background:"#fef2f2",color:"#ef4444",border:"1px solid #fee2e2",borderRadius:8,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Delete Reminder</button>
      </div>
    </div>
  );
}

// ── Reminders Screen ──────────────────────────────────
function RemindersScreen({onMenu}) {
  const [reminders,setReminders] = useState(initReminders);
  const [sel,setSel] = useState(null);

  if(sel!==null) {
    const r = reminders.find(x=>x.id===sel);
    if(!r) { setSel(null); return null; }
    return <ReminderEdit reminder={r} onBack={()=>setSel(null)}
      onSave={updated=>{setReminders(p=>p.map(x=>x.id===updated.id?updated:x));setSel(null);}}
      onDelete={id=>{setReminders(p=>p.filter(x=>x.id!==id));setSel(null);}}/>;
  }

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:"#fff"}}>
      <TopBar title="Reminders" sub={`${reminders.filter(r=>r.enabled).length} active`} onMenu={onMenu} right={<button style={{background:"none",border:"none",cursor:"pointer",color:"#111",padding:4,display:"flex"}}><PlusIco/></button>}/>
      <div style={{flex:1,overflowY:"auto"}}>
        {reminders.length===0?<EmptyState icon={BellIco} title="No reminders" sub={`Say "Remind me to..." to create one`}/>:reminders.map(r=>(
          <div key={r.id} onClick={()=>setSel(r.id)} style={{padding:"14px 16px",borderBottom:"1px solid #f7f7f7",cursor:"pointer",display:"flex",alignItems:"center",gap:12,background:r.enabled?"#fff":"#fafafa"}}>
            <div style={{width:3,height:28,background:r.enabled?"#111":"#ddd",borderRadius:2,flexShrink:0}}/>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:14,fontWeight:500,color:r.enabled?"#111":"#bbb"}}>{r.title}</div>
              <div style={{fontSize:12,color:"#999",marginTop:2}}>{r.days.join(", ")} · {r.time}</div>
              {r.enabled&&r.streak>0&&<div style={{fontSize:11,color:"#f59e0b",marginTop:2,display:"flex",alignItems:"center",gap:3}}><FireIco/>{r.streak} day streak</div>}
            </div>
            <Toggle value={r.enabled} onChange={e=>{e.stopPropagation();setReminders(p=>p.map(x=>x.id===r.id?{...x,enabled:!x.enabled}:x));}}/>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Dashboard Screen ──────────────────────────────────
function DashboardScreen({onMenu}) {
  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:"#f5f5f5"}}>
      <TopBar title="Dashboard" sub="This week" onMenu={onMenu}/>
      <div style={{flex:1,overflowY:"auto",padding:16}}>
        <div style={{background:"#fff",borderRadius:12,padding:16,marginBottom:14}}>
          <div style={{fontSize:11,fontWeight:600,color:"#aaa",marginBottom:12,textTransform:"uppercase"}}>Activity</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            {[{label:"Conversations",value:dashData.conversations},{label:"Meetings",value:dashData.meetings},{label:"Tasks Done",value:`${dashData.tasksDone}/${dashData.tasksTotal}`},{label:"Hours",value:`${dashData.hours}h`}].map((s,i)=>(
              <div key={i} style={{padding:12,background:"#f9f9f9",borderRadius:8}}><div style={{fontSize:11,color:"#999",marginBottom:4}}>{s.label}</div><div style={{fontSize:22,fontWeight:700,color:"#111"}}>{s.value}</div></div>
            ))}
          </div>
        </div>
        <div style={{background:"#fff",borderRadius:12,padding:16,marginBottom:14}}>
          <div style={{fontSize:11,fontWeight:600,color:"#aaa",marginBottom:12,textTransform:"uppercase"}}>Top People</div>
          {dashData.topPeople.map((p,i)=>(
            <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:i<dashData.topPeople.length-1?"1px solid #f5f5f5":"none"}}>
              <div style={{fontSize:13,color:"#111",fontWeight:500}}>{p.name}</div>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <div style={{height:4,width:p.n*3,background:"#111",borderRadius:2}}/>
                <div style={{fontSize:12,color:"#999",minWidth:20}}>{p.n}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={{background:"#fff",borderRadius:12,padding:16,marginBottom:14}}>
          <div style={{fontSize:11,fontWeight:600,color:"#aaa",marginBottom:12,textTransform:"uppercase"}}>Top Topics</div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {dashData.topTopics.map((t,i)=>(
              <div key={i} style={{padding:"6px 12px",background:"#f0f0f0",borderRadius:20,fontSize:12,color:"#555"}}>{t.t} <span style={{color:"#999"}}>({t.n})</span></div>
            ))}
          </div>
        </div>
        <div style={{background:"#fff",borderRadius:12,padding:16}}>
          <div style={{fontSize:11,fontWeight:600,color:"#aaa",marginBottom:12,textTransform:"uppercase"}}>Sentiment</div>
          <div style={{display:"flex",gap:8}}>
            {[{l:"Positive",v:dashData.sentiment.pos,bg:"#dcfce7",c:"#16a34a"},{l:"Neutral",v:dashData.sentiment.neu,bg:"#f0f0f0",c:"#666"},{l:"Negative",v:dashData.sentiment.neg,bg:"#fee2e2",c:"#ef4444"}].map((s,i)=>(
              <div key={i} style={{flex:1,padding:10,background:s.bg,borderRadius:8,textAlign:"center"}}>
                <div style={{fontSize:11,color:"#666",marginBottom:4}}>{s.l}</div>
                <div style={{fontSize:20,fontWeight:700,color:s.c}}>{s.v}%</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Settings Screen ───────────────────────────────────
// ── Wake Word Setup Screen ────────────────────────────
function WakeWordScreen({onBack, wakeName, setWakeName, wakeEnabled, setWakeEnabled, speakWhenScreen, setSpeakWhenScreen, speakWhenLocked, setSpeakWhenLocked}) {
  const [editName, setEditName] = useState(wakeName);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const suggestions = ["Aurva","David","Ahmad","Alex","Nova","Echo","Aria","Max"];

  const handleTest = () => {
    setTesting(true);
    setTestResult(null);
    setTimeout(() => {
      setTesting(false);
      setTestResult("Wake word detected! ✓");
      setTimeout(() => setTestResult(null), 2000);
    }, 2000);
  };

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:"#f5f5f5"}}>
      <TopBar title="Wake Word" sub="Your assistant's name" onBack={onBack}/>
      <div style={{flex:1,overflowY:"auto",padding:16,display:"flex",flexDirection:"column",gap:14}}>

        {/* Enable toggle */}
        <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #f0f0f0"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <div>
              <div style={{fontSize:15,fontWeight:600,color:"#111"}}>Always Listening</div>
              <div style={{fontSize:12,color:"#999",marginTop:3}}>Phone listens for wake word at all times</div>
            </div>
            <Toggle value={wakeEnabled} onChange={()=>setWakeEnabled(v=>!v)}/>
          </div>
          {wakeEnabled && (
            <div style={{marginTop:12,padding:"10px 12px",background:"#f0fdf4",borderRadius:8,display:"flex",alignItems:"center",gap:8}}>
              <div style={{width:8,height:8,borderRadius:"50%",background:"#22c55e",animation:"pulse 2s infinite",flexShrink:0}}/>
              <div style={{fontSize:12,color:"#16a34a",fontWeight:500}}>Listening for "{editName}"...</div>
            </div>
          )}
        </div>

        {/* Name input */}
        <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #f0f0f0"}}>
          <div style={{fontSize:11,fontWeight:600,color:"#aaa",marginBottom:10,textTransform:"uppercase",letterSpacing:"0.6px"}}>Assistant Name</div>
          <input
            value={editName}
            onChange={e=>setEditName(e.target.value)}
            placeholder="e.g. David, Ahmad, Nova..."
            style={{width:"100%",padding:"12px 14px",borderRadius:10,border:"1.5px solid #e5e5e5",fontSize:16,outline:"none",color:"#111",marginBottom:12,fontFamily:"inherit"}}
          />
          <div style={{fontSize:11,color:"#aaa",marginBottom:8}}>Suggestions:</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:14}}>
            {suggestions.map(s=>(
              <button key={s} onClick={()=>setEditName(s)} style={{padding:"6px 14px",background:editName===s?"#111":"#f5f5f5",color:editName===s?"#fff":"#555",border:"none",borderRadius:20,fontSize:13,cursor:"pointer",fontFamily:"inherit",transition:"all 0.15s"}}>{s}</button>
            ))}
          </div>
          <button onClick={()=>{setWakeName(editName);}} style={{width:"100%",padding:"11px",background:"#111",color:"#fff",border:"none",borderRadius:10,fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
            Save Name
          </button>
        </div>

        {/* Test wake word */}
        <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #f0f0f0"}}>
          <div style={{fontSize:11,fontWeight:600,color:"#aaa",marginBottom:10,textTransform:"uppercase",letterSpacing:"0.6px"}}>Test Wake Word</div>
          <div style={{fontSize:13,color:"#555",marginBottom:12}}>Say <span style={{fontWeight:600,color:"#111"}}>"{editName}"</span> out loud to test if your phone detects it.</div>
          <button onClick={handleTest} style={{width:"100%",padding:"11px",background:testing?"#f5f5f5":"#fff",color:"#111",border:"1.5px solid #e5e5e5",borderRadius:10,fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
            {testing ? (
              <><div style={{width:8,height:8,borderRadius:"50%",background:"#ef4444",animation:"pulse 1s infinite"}}/> Listening...</>
            ) : "🎙 Test Now"}
          </button>
          {testResult && <div style={{marginTop:10,padding:"10px 12px",background:"#f0fdf4",borderRadius:8,fontSize:13,color:"#16a34a",fontWeight:500,textAlign:"center"}}>{testResult}</div>}
        </div>

        {/* Response mode */}
        <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #f0f0f0"}}>
          <div style={{fontSize:11,fontWeight:600,color:"#aaa",marginBottom:12,textTransform:"uppercase",letterSpacing:"0.6px"}}>Response Mode</div>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
            <div>
              <div style={{fontSize:14,fontWeight:500,color:"#111"}}>Speak when screen is ON</div>
              <div style={{fontSize:12,color:"#999",marginTop:2}}>Read responses aloud even when app is visible</div>
            </div>
            <Toggle value={speakWhenScreen} onChange={()=>setSpeakWhenScreen(v=>!v)}/>
          </div>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <div>
              <div style={{fontSize:14,fontWeight:500,color:"#111"}}>Speak when screen is OFF</div>
              <div style={{fontSize:12,color:"#999",marginTop:2}}>Read responses aloud when phone is locked</div>
            </div>
            <Toggle value={speakWhenLocked} onChange={()=>setSpeakWhenLocked(v=>!v)}/>
          </div>
          <div style={{marginTop:14,padding:"10px 12px",background:"#f8f8f8",borderRadius:8}}>
            <div style={{fontSize:11,color:"#aaa",fontWeight:600,marginBottom:4}}>CURRENT BEHAVIOUR</div>
            <div style={{fontSize:12,color:"#555",lineHeight:1.6}}>
              {speakWhenScreen && speakWhenLocked && "Always speaks responses aloud."}
              {!speakWhenScreen && speakWhenLocked && "Speaks when screen is off. Shows on screen when app is open."}
              {speakWhenScreen && !speakWhenLocked && "Always speaks aloud, even when screen is on."}
              {!speakWhenScreen && !speakWhenLocked && "Always silent — responses shown on screen only."}
            </div>
          </div>
        </div>

        {/* Voice commands list */}
        <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #f0f0f0"}}>
          <div style={{fontSize:11,fontWeight:600,color:"#aaa",marginBottom:12,textTransform:"uppercase",letterSpacing:"0.6px"}}>Example Commands</div>
          {[
            {cmd:`"${editName}, start recording a meeting"`, action:"Starts Meeting Mode"},
            {cmd:`"${editName}, what's my plan for today?"`, action:"Reads today's calendar"},
            {cmd:`"${editName}, add soap to my shopping list"`, action:"Creates a task"},
            {cmd:`"${editName}, summarize my last meeting"`, action:"Reads meeting summary"},
            {cmd:`"${editName}, remind me to call Sam tomorrow"`, action:"Sets a reminder"},
            {cmd:`"${editName}, who did I meet today?"`, action:"Reads today's conversations"},
          ].map((c,i)=>(
            <div key={i} style={{padding:"9px 0",borderBottom:i<5?"1px solid #f5f5f5":"none"}}>
              <div style={{fontSize:12,fontWeight:500,color:"#111",marginBottom:2}}>{c.cmd}</div>
              <div style={{fontSize:11,color:"#aaa"}}>→ {c.action}</div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}

// ── Settings Screen ────────────────────────────────────
function SettingsScreen({onMenu}) {
  const [llm,setLlm] = useState("online");
  const [autoCal,setAutoCal] = useState(true);
  const [autoTasks,setAutoTasks] = useState(true);
  const [haptic,setHaptic] = useState(true);
  const [sound,setSound] = useState(true);
  const [dark,setDark] = useState(false);
  const [lang,setLang] = useState("English");
  const [services,setServices] = useState([{name:"Google Calendar",on:true},{name:"Google Tasks",on:true},{name:"Google Docs",on:false},{name:"Google Drive",on:true},{name:"Gmail",on:false}]);
  const toggleSvc = n=>setServices(p=>p.map(s=>s.name===n?{...s,on:!s.on}:s));

  // Wake word state
  const [wakeName,setWakeName] = useState("Aurva");
  const [wakeEnabled,setWakeEnabled] = useState(true);
  const [speakWhenScreen,setSpeakWhenScreen] = useState(false);
  const [speakWhenLocked,setSpeakWhenLocked] = useState(true);
  const [showWakeWord,setShowWakeWord] = useState(false);

  if(showWakeWord) return (
    <WakeWordScreen
      onBack={()=>setShowWakeWord(false)}
      wakeName={wakeName} setWakeName={setWakeName}
      wakeEnabled={wakeEnabled} setWakeEnabled={setWakeEnabled}
      speakWhenScreen={speakWhenScreen} setSpeakWhenScreen={setSpeakWhenScreen}
      speakWhenLocked={speakWhenLocked} setSpeakWhenLocked={setSpeakWhenLocked}
    />
  );

  const Section=({title,children})=>(
    <div>
      <div style={{fontSize:11,fontWeight:600,color:"#aaa",letterSpacing:"0.8px",padding:"14px 20px 6px",background:"#f5f5f5",textTransform:"uppercase"}}>{title}</div>
      <div style={{background:"#fff",borderTop:"1px solid #f0f0f0",borderBottom:"1px solid #f0f0f0"}}>{children}</div>
    </div>
  );
  const Row=({label,sub,right,danger,onTap})=>(
    <div onClick={onTap} style={{padding:"13px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:"1px solid #f7f7f7",background:"#fff",cursor:onTap?"pointer":"default"}} onMouseEnter={e=>{if(onTap)e.currentTarget.style.background="#fafafa";}} onMouseLeave={e=>{if(onTap)e.currentTarget.style.background="#fff";}}>
      <div style={{flex:1}}>
        <div style={{fontSize:15,color:danger?"#ef4444":"#111",fontWeight:500}}>{label}</div>
        {sub&&<div style={{fontSize:12,color:"#999",marginTop:2}}>{sub}</div>}
      </div>
      {right&&<div style={{marginLeft:12,flexShrink:0}}>{right}</div>}
    </div>
  );

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:"#f5f5f5"}}>
      <TopBar title="Settings" onMenu={onMenu}/>
      <div style={{flex:1,overflowY:"auto"}}>
        <Section title="Account">
          <Row label="Profile" sub="Kaunas · KTU Researcher" right={<ChevR/>} onTap={()=>{}}/>
          <Row label="Billing & Subscription" right={<ChevR/>} onTap={()=>{}}/>
        </Section>
        <Section title="Wake Word">
          <Row
            label="Assistant Name"
            sub={wakeEnabled ? `Listening for "${wakeName}"` : `"${wakeName}" — disabled`}
            right={<div style={{display:"flex",alignItems:"center",gap:8}}><div style={{width:7,height:7,borderRadius:"50%",background:wakeEnabled?"#22c55e":"#ddd"}}/><ChevR/></div>}
            onTap={()=>setShowWakeWord(true)}
          />
          <Row
            label="Speak when screen is off"
            sub="Read responses aloud when phone is locked"
            right={<Toggle value={speakWhenLocked} onChange={()=>setSpeakWhenLocked(v=>!v)}/>}
          />
          <Row
            label="Speak when screen is on"
            sub="Read responses aloud when app is open"
            right={<Toggle value={speakWhenScreen} onChange={()=>setSpeakWhenScreen(v=>!v)}/>}
          />
        </Section>
        <Section title="Connected Services">
          {services.map(s=><Row key={s.name} label={s.name} sub={s.on?"Connected":"Not connected"} right={<Toggle value={s.on} onChange={()=>toggleSvc(s.name)}/>}/>)}
        </Section>
        <Section title="Assistant">
          <Row label="LLM Mode" sub={llm==="online"?"Gemini API":"Local model"} right={
            <div style={{display:"flex",border:"1px solid #e5e5e5",borderRadius:6,overflow:"hidden"}}>
              {["online","offline"].map(m=><button key={m} onClick={e=>{e.stopPropagation();setLlm(m);}} style={{padding:"4px 10px",border:"none",cursor:"pointer",fontSize:11,fontWeight:500,background:llm===m?"#111":"#fff",color:llm===m?"#fff":"#999",fontFamily:"inherit"}}>{m}</button>)}
            </div>
          }/>
          <Row label="Auto-add to Calendar" sub="Create events automatically" right={<Toggle value={autoCal} onChange={()=>setAutoCal(v=>!v)}/>}/>
          <Row label="Auto-create Tasks" sub="Convert TODOs automatically" right={<Toggle value={autoTasks} onChange={()=>setAutoTasks(v=>!v)}/>}/>
        </Section>
        <Section title="Preferences">
          <Row label="Speech Language" sub={lang} right={<select value={lang} onChange={e=>setLang(e.target.value)} style={{border:"1px solid #e5e5e5",borderRadius:4,padding:"4px 8px",fontSize:12,background:"#fff",fontFamily:"inherit"}}><option>English</option><option>Lithuanian</option><option>Mandarin</option></select>}/>
          <Row label="Color Mode" sub={dark?"Dark":"System"} right={<Toggle value={dark} onChange={()=>setDark(v=>!v)}/>}/>
        </Section>
        <Section title="Feedback & Accessibility">
          <Row label="Haptic Feedback" sub="Vibration on actions" right={<Toggle value={haptic} onChange={()=>setHaptic(v=>!v)}/>}/>
          <Row label="Sound Effects" sub="Notification sounds" right={<Toggle value={sound} onChange={()=>setSound(v=>!v)}/>}/>
        </Section>
        <Section title="Privacy & Security">
          <Row label="Privacy Settings" right={<ChevR/>} onTap={()=>{}}/>
          <Row label="Data & Privacy" right={<ChevR/>} onTap={()=>{}}/>
          <Row label="Shared Links" right={<ChevR/>} onTap={()=>{}}/>
        </Section>
        <Section title="Memory">
          <Row label="Conversations saved" sub="Stored in Google Drive" right={<span style={{fontSize:14,color:"#999"}}>47</span>}/>
          <Row label="People profiles" right={<span style={{fontSize:14,color:"#999"}}>12</span>}/>
          <Row label="Storage used" right={<span style={{fontSize:14,color:"#999"}}>18.4 MB</span>}/>
          <Row label="Review old conversations" sub="2 conversations older than 30 days" right={<ChevR/>} onTap={()=>{}}/>
        </Section>
        <Section title="About">
          <Row label="About Aurva" sub="Version 1.0.0" right={<ChevR/>} onTap={()=>{}}/>
          <Row label="Help & Support" right={<ChevR/>} onTap={()=>{}}/>
        </Section>
        <Section title="">
          <Row label="Log Out" danger onTap={()=>alert("Logged out")}/>
        </Section>
        <div style={{height:20}}/>
      </div>
    </div>
  );
}

// ── Root ──────────────────────────────────────────────
export default function App() {
  const [screen,setScreen] = useState(S.ONBOARD);
  const [menuOpen,setMenuOpen] = useState(false);
  const onMenu = ()=>setMenuOpen(true);

  return (
    <div style={{display:"flex",justifyContent:"center",alignItems:"center",minHeight:"100vh",background:"#e8e8e8",fontFamily:"-apple-system,BlinkMacSystemFont,'SF Pro Text',sans-serif"}}>
      <style>{`*{box-sizing:border-box;margin:0;padding:0;}button,input,select,textarea{font-family:inherit;}::-webkit-scrollbar{width:0;}@keyframes pulse{0%,100%{opacity:1;}50%{opacity:0.3;}}@keyframes bounce{0%,100%{transform:translateY(0);}50%{transform:translateY(-4px);}}`}</style>
      <div style={{width:375,height:780,background:"#fff",borderRadius:44,boxShadow:"0 30px 80px rgba(0,0,0,0.25)",overflow:"hidden",display:"flex",flexDirection:"column",position:"relative"}}>
        {/* Status bar */}
        {screen!==S.ONBOARD&&(
          <div style={{height:44,background:"#fff",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 24px",flexShrink:0,position:"relative",zIndex:10}}>
            <span style={{fontSize:13,fontWeight:600,color:"#111"}}>9:41</span>
            <div style={{width:120,height:30,background:"#000",borderRadius:20,position:"absolute",left:"50%",transform:"translateX(-50%)"}}/>
            <div style={{display:"flex",gap:5,alignItems:"center",zIndex:11}}>
              <div style={{display:"flex",gap:2}}>{[4,3,2].map((h,i)=><div key={i} style={{width:3,height:h+6,background:"#111",borderRadius:1}}/>)}</div>
              <div>●</div>
              <div style={{width:22,height:12,border:"1.5px solid #111",borderRadius:3,position:"relative"}}>
                <div style={{position:"absolute",left:1,top:1,bottom:1,width:"75%",background:"#111",borderRadius:1}}/>
              </div>
            </div>
          </div>
        )}
        {/* Content */}
        <div style={{flex:1,overflow:"hidden",display:"flex",flexDirection:"column"}}>
          {screen===S.ONBOARD&&<Onboarding onDone={()=>setScreen(S.HOME)}/>}
          {screen===S.HOME&&<HomeScreen onMenu={onMenu}/>}
          {screen===S.MEETING&&<MeetingScreen onMenu={onMenu}/>}
          {screen===S.SEARCH&&<SearchScreen onMenu={onMenu}/>}
          {screen===S.HISTORY&&<HistoryScreen onMenu={onMenu}/>}
          {screen===S.PEOPLE&&<PeopleScreen onMenu={onMenu}/>}
          {screen===S.TASKS&&<TasksScreen onMenu={onMenu}/>}
          {screen===S.REMINDERS&&<RemindersScreen onMenu={onMenu}/>}
          {screen===S.DASHBOARD&&<DashboardScreen onMenu={onMenu}/>}
          {screen===S.SETTINGS&&<SettingsScreen onMenu={onMenu}/>}
        </div>
        {/* Side Menu */}
        {screen!==S.ONBOARD&&<SideMenu isOpen={menuOpen} onClose={()=>setMenuOpen(false)} screen={screen} setScreen={setScreen} onSettings={()=>{setScreen(S.SETTINGS);setMenuOpen(false);}}/>}
      </div>
    </div>
  );
}
