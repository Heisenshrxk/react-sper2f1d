import React, { useState, useEffect } from "react";

// ── Constants ─────────────────────────────────────────────────────────────
const ADMIN_PASSWORD = "bwf2026";
const BWF_COLORS = { black:"#0a0a0f",cardBg:"#16161f",border:"#2a2a3a",gold:"#c9a84c",red:"#cc2936",white:"#f0f0f5",muted:"#7a7a96" };
const AGE_CATEGORIES = ["U15","U17","U20","Senior"];
const WEIGHT_CLASSES = { U15:["38","41","44","48","52","57","62","68","75","85"], U17:["45","48","51","55","60","65","71","80","92","110"], U20:["57","61","65","70","74","79","86","92","97","125"], Senior:["57","61","65","70","74","79","86","92","97","125"] };
const ROUND_LABELS = ["Round of 16","Quarter-Final","Semi-Final","Bronze Match","Final"];
const RESULT_CODES = {
  VFA:{label:"VFA",desc:"Victory by Fall",classif:5},VCA:{label:"VCA",desc:"Victory by 3 Cautions",classif:5},
  DSQ:{label:"DSQ",desc:"Disqualification",classif:5},VIN:{label:"VIN",desc:"Victory by Injury",classif:5},
  VFO:{label:"VFO",desc:"Victory by Forfeit",classif:5},VSU:{label:"VSU",desc:"Technical Superiority (0)",classif:4},
  VSU1:{label:"VSU1",desc:"Technical Superiority (+1)",classif:4},VPO:{label:"VPO",desc:"Victory by Points (0)",classif:3},
  VPO1:{label:"VPO1",desc:"Victory by Points (+1)",classif:3},
};
const WIN_ICONS = {VFA:"⚡",VCA:"🟥",DSQ:"🟥",VIN:"🩹",VFO:"🚫",VSU:"🔥",VSU1:"🔥",VPO:"📊",VPO1:"📊"};
const POINTS_SYSTEM = { belgian_champs:{1:150,2:100,3:70,"4-5":50,other:30}, ranking_tournament:{1:100,2:70,3:50,"4-5":30,other:10} };

const DEFAULT_CLUBS = ["Worstelclub Roeselare","Borz Antwerpen","Sultan Liège","Brussels Eagles","Shocx MMA","Wolves Namur","Wrestling Oostende"];

const STORAGE_KEY = "bwf_data_v1";

const defaultData = () => ({
  clubs: DEFAULT_CLUBS,
  athletes: [],
  tournaments: [],
  bouts: [],
  placements: [],
});

// ── Storage ───────────────────────────────────────────────────────────────
const loadData = () => { try { const d=localStorage.getItem(STORAGE_KEY); return d?JSON.parse(d):defaultData(); } catch(e){ return defaultData(); } };
const saveData = (d) => { try { localStorage.setItem(STORAGE_KEY,JSON.stringify(d)); } catch(e){} };

// ── Helpers ───────────────────────────────────────────────────────────────
const uid = () => Math.random().toString(36).slice(2,10);

const getAthletePoints = (athleteId, placements, bouts, tournaments) => {
  let pts = 0;
  placements.filter(p=>p.athleteId===athleteId).forEach(p=>{
    const t=tournaments.find(t=>t.id===p.tournamentId);
    if(!t) return;
    const sys = POINTS_SYSTEM[t.type];
    if(p.place===1) pts+=sys[1];
    else if(p.place===2) pts+=sys[2];
    else if(p.place===3) pts+=sys[3];
    else if(p.place<=5) pts+=sys["4-5"];
    else pts+=sys.other;
  });
  return pts;
};

const getAthleteBouts = (athleteId, bouts) => bouts.filter(b=>b.athlete1Id===athleteId||b.athlete2Id===athleteId).map(b=>{
  const isA1 = b.athlete1Id===athleteId;
  const myScore = isA1?b.score1:b.score2;
  const oppScore = isA1?b.score2:b.score1;
  const win = isA1?b.winner===1:b.winner===2;
  return {...b, myScore, oppScore, result:win?"W":"L", opponentId:isA1?b.athlete2Id:b.athlete1Id };
});

const getClubPoints = (clubName, athletes, placements, bouts, tournaments, category=null) => {
  const clubAthletes = athletes.filter(a=>a.club===clubName&&(!category||a.category===category));
  return clubAthletes.reduce((sum,a)=>sum+getAthletePoints(a.id,placements,bouts,tournaments),0);
};

const medalColors={1:"#c9a84c",2:"#9ba3af",3:"#cd7f32"};
const RankBadge=({rank})=>rank<=3
  ?<div style={{width:32,height:32,borderRadius:"50%",background:`radial-gradient(circle at 35% 35%,${medalColors[rank]}cc,${medalColors[rank]}66)`,border:`2px solid ${medalColors[rank]}`,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Bebas Neue',sans-serif",fontSize:15,color:rank===1?"#0a0a0f":"#f0f0f5",fontWeight:700,flexShrink:0}}>{rank}</div>
  :<div style={{width:32,height:32,borderRadius:"50%",background:"#1e1e2a",border:"1px solid #2a2a3a",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Bebas Neue',sans-serif",fontSize:14,color:"#7a7a96",flexShrink:0}}>{rank}</div>;

const Input=({label,...props})=>(
  <div style={{marginBottom:14}}>
    {label&&<div style={{fontSize:10,color:"#7a7a96",fontFamily:"'DM Mono',monospace",letterSpacing:2,marginBottom:6,textTransform:"uppercase"}}>{label}</div>}
    <input {...props} style={{width:"100%",background:"#1a1a24",border:"1px solid #2a2a3a",borderRadius:8,padding:"9px 12px",color:"#f0f0f5",fontSize:13,fontFamily:"'DM Sans',sans-serif",outline:"none",boxSizing:"border-box",...props.style}}/>
  </div>
);

const Select=({label,children,...props})=>(
  <div style={{marginBottom:14}}>
    {label&&<div style={{fontSize:10,color:"#7a7a96",fontFamily:"'DM Mono',monospace",letterSpacing:2,marginBottom:6,textTransform:"uppercase"}}>{label}</div>}
    <select {...props} style={{width:"100%",background:"#1a1a24",border:"1px solid #2a2a3a",borderRadius:8,padding:"9px 12px",color:"#f0f0f5",fontSize:13,fontFamily:"'DM Sans',sans-serif",outline:"none",boxSizing:"border-box",...props.style}}>{children}</select>
  </div>
);

const Btn=({children,variant="primary",small,...props})=>{
  const bg = variant==="primary"?"linear-gradient(135deg,#cc2936,#a01f2a)":variant==="gold"?"linear-gradient(135deg,#c9a84c,#a07828)":variant==="danger"?"#2a1a1a":"#1e1e2a";
  const border = variant==="danger"?"1px solid #cc293655":variant==="ghost"?"1px solid #2a2a3a":"none";
  return <button {...props} style={{background:bg,border,color:variant==="gold"?"#0a0a0f":"#f0f0f5",padding:small?"5px 12px":"9px 18px",borderRadius:8,cursor:"pointer",fontFamily:"'DM Mono',monospace",fontSize:small?11:12,letterSpacing:1,...props.style}}>{children}</button>;
};

const Card=({children,style={}})=><div style={{background:"#16161f",border:"1px solid #2a2a3a",borderRadius:12,padding:"20px 22px",...style}}>{children}</div>;
const SectionTitle=({children})=><div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:22,letterSpacing:3,color:"#f0f0f5",marginBottom:16}}>{children}</div>;

// ── Athlete Modal ─────────────────────────────────────────────────────────
function AthleteModal({athlete,data,onClose}){
  const [tab,setTab]=useState("stats");
  const {athletes,bouts,tournaments,clubs}=data;
  const myBouts=getAthleteBouts(athlete.id,bouts);
  const totalScored=myBouts.reduce((a,b)=>a+b.myScore,0);
  const totalConceded=myBouts.reduce((a,b)=>a+b.oppScore,0);
  const wins=myBouts.filter(b=>b.result==="W").length;
  const losses=myBouts.filter(b=>b.result==="L").length;
  const winRate=myBouts.length?Math.round(wins/myBouts.length*100):0;
  const byCode={};
  Object.keys(RESULT_CODES).forEach(c=>{byCode[c]={W:0,L:0};});
  myBouts.forEach(b=>{if(byCode[b.code]) byCode[b.code][b.result]++;});
  const byEvent=myBouts.reduce((acc,b)=>{const t=tournaments.find(t=>t.id===b.tournamentId);const k=t?t.name:"Unknown";(acc[k]=acc[k]||{bouts:[],t}).bouts.push(b);if(t)acc[k].t=t;return acc;},{});

  return(
    <div style={{position:"fixed",inset:0,zIndex:999,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,0.8)",backdropFilter:"blur(6px)",padding:16}} onClick={onClose}>
      <div style={{background:"#16161f",border:"1px solid #2a2a3a",borderRadius:18,width:"100%",maxWidth:700,maxHeight:"92vh",overflowY:"auto"}} onClick={e=>e.stopPropagation()}>
        <div style={{padding:"22px 26px 0",borderBottom:"1px solid #2a2a3a",paddingBottom:16}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
            <div>
              <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:26,letterSpacing:2,color:"#f0f0f5"}}>{athlete.name}</div>
              <div style={{fontSize:12,color:"#7a7a96",marginTop:2}}>{athlete.club} · {athlete.weightClass}kg · {athlete.category}</div>
            </div>
            <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4}}>
              <button onClick={onClose} style={{background:"#1e1e2a",border:"1px solid #2a2a3a",color:"#7a7a96",width:30,height:30,borderRadius:7,cursor:"pointer",fontSize:15}}>✕</button>
              <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:26,color:"#c9a84c",lineHeight:1}}>{getAthletePoints(athlete.id,data.placements,bouts,tournaments)}</div>
              <div style={{fontSize:9,color:"#5a5a70",fontFamily:"'DM Mono',monospace",letterSpacing:2}}>RANKING PTS</div>
            </div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:8,marginTop:14}}>
            {[{label:"Wins",val:wins,color:"#22c55e"},{label:"Losses",val:losses,color:"#ef4444"},{label:"Bouts",val:myBouts.length,color:"#c9a84c"},{label:"Scored",val:totalScored,color:"#38bdf8"},{label:"Conceded",val:totalConceded,color:"#f97316"}].map(item=>(
              <div key={item.label} style={{background:"#1e1e2a",border:"1px solid #2a2a3a",borderRadius:10,padding:"10px 6px",textAlign:"center"}}>
                <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:24,color:item.color,lineHeight:1}}>{item.val}</div>
                <div style={{fontSize:9,color:"#5a5a70",fontFamily:"'DM Mono',monospace",letterSpacing:1,marginTop:3}}>{item.label}</div>
              </div>
            ))}
          </div>
          <div style={{marginTop:12}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
              <span style={{fontSize:10,color:"#5a5a70",fontFamily:"'DM Mono',monospace"}}>WIN RATE</span>
              <span style={{fontSize:10,color:"#22c55e",fontFamily:"'DM Mono',monospace"}}>{winRate}%</span>
            </div>
            <div style={{height:5,background:"#2a2a3a",borderRadius:4,overflow:"hidden"}}>
              <div style={{height:"100%",width:`${winRate}%`,background:"linear-gradient(90deg,#22c55e,#16a34a)",borderRadius:4}}/>
            </div>
          </div>
          <div style={{display:"flex",gap:4,marginTop:14}}>
            {[["stats","Win Methods"],["bouts","Bout History"]].map(([id,lbl])=>(
              <button key={id} onClick={()=>setTab(id)} style={{padding:"7px 18px",background:tab===id?"#cc2936":"transparent",border:tab===id?"none":"1px solid #2a2a3a",borderRadius:8,cursor:"pointer",color:tab===id?"#fff":"#7a7a96",fontFamily:"'DM Mono',monospace",fontSize:11,letterSpacing:1}}>{lbl}</button>
            ))}
          </div>
        </div>
        {tab==="stats"&&(
          <div style={{padding:"18px 26px"}}>
            <div style={{fontSize:9,color:"#5a5a70",fontFamily:"'DM Mono',monospace",letterSpacing:2,marginBottom:12}}>WIN / LOSS BY RESULT CODE</div>
            <div style={{display:"flex",flexDirection:"column",gap:6}}>
              {Object.entries(RESULT_CODES).map(([code,rc])=>{
                const w=byCode[code]?.W||0,l=byCode[code]?.L||0;
                if(w+l===0) return null;
                const pct=Math.round(w/(w+l)*100);
                return(
                  <div key={code} style={{background:"#1a1a24",border:"1px solid #22223a",borderRadius:10,padding:"11px 14px"}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <span style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:16,color:"#c9a84c",background:"#1e1a08",border:"1px solid #c9a84c33",borderRadius:5,padding:"1px 8px"}}>{rc.label}</span>
                        <span style={{fontSize:12,color:"#9090a8"}}>{rc.desc}</span>
                        <span style={{fontSize:10,color:"#5a5a70",background:"#111",padding:"1px 7px",borderRadius:5,fontFamily:"'DM Mono',monospace"}}>{rc.classif} classif. pts</span>
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <span style={{color:"#22c55e",fontFamily:"'Bebas Neue',sans-serif",fontSize:20,minWidth:24,textAlign:"center"}}>{w}</span>
                        <span style={{color:"#3a3a50",fontSize:11}}>W–L</span>
                        <span style={{color:"#ef4444",fontFamily:"'Bebas Neue',sans-serif",fontSize:20,minWidth:24,textAlign:"center"}}>{l}</span>
                      </div>
                    </div>
                    <div style={{height:3,background:"#2a2a3a",borderRadius:3,overflow:"hidden"}}>
                      <div style={{height:"100%",width:`${pct}%`,background:"linear-gradient(90deg,#22c55e,#16a34a)",borderRadius:3}}/>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{marginTop:14,display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              <div style={{background:"linear-gradient(135deg,#0a1a10,#0d1f14)",border:"1px solid #22c55e33",borderRadius:10,padding:"14px 16px",textAlign:"center"}}>
                <div style={{fontSize:9,color:"#5a5a70",fontFamily:"'DM Mono',monospace",letterSpacing:2,marginBottom:6}}>TOTAL SCORED — ALL TOURNAMENTS</div>
                <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:38,color:"#22c55e",lineHeight:1}}>{totalScored}</div>
                <div style={{fontSize:10,color:"#16a34a",marginTop:4}}>technical points scored</div>
              </div>
              <div style={{background:"linear-gradient(135deg,#1a0a0a,#1f0d0d)",border:"1px solid #ef444433",borderRadius:10,padding:"14px 16px",textAlign:"center"}}>
                <div style={{fontSize:9,color:"#5a5a70",fontFamily:"'DM Mono',monospace",letterSpacing:2,marginBottom:6}}>TOTAL CONCEDED — ALL TOURNAMENTS</div>
                <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:38,color:"#ef4444",lineHeight:1}}>{totalConceded}</div>
                <div style={{fontSize:10,color:"#dc2626",marginTop:4}}>technical points conceded</div>
              </div>
            </div>
          </div>
        )}
        {tab==="bouts"&&(
          <div style={{padding:"18px 26px"}}>
            <div style={{fontSize:9,color:"#5a5a70",fontFamily:"'DM Mono',monospace",letterSpacing:2,marginBottom:14}}>BOUT HISTORY · PER MATCH SCORES</div>
            {myBouts.length===0&&<div style={{color:"#5a5a70",fontSize:13}}>No bouts recorded yet.</div>}
            {Object.entries(byEvent).map(([evName,{bouts:evBouts,t}])=>(
              <div key={evName} style={{marginBottom:18}}>
                <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8,paddingBottom:6,borderBottom:"1px solid #22223a"}}>
                  <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:14,letterSpacing:1,color:"#c9a84c"}}>{evName}</div>
                  {t&&<div style={{fontSize:10,color:"#5a5a70",fontFamily:"'DM Mono',monospace"}}>{t.date}</div>}
                  <div style={{marginLeft:"auto",fontSize:9,background:t?.type==="belgian_champs"?"#c9a84c22":"#1e3a8a22",border:`1px solid ${t?.type==="belgian_champs"?"#c9a84c44":"#3b5fc044"}`,color:t?.type==="belgian_champs"?"#c9a84c":"#93b4ff",padding:"2px 8px",borderRadius:5,fontFamily:"'DM Mono',monospace"}}>{t?.type==="belgian_champs"?"BE CHAMPS":"RANKING"}</div>
                </div>
                {evBouts.map((b,i)=>{
                  const opp=athletes.find(a=>a.id===b.opponentId);
                  return(
                    <div key={i} style={{display:"grid",gridTemplateColumns:"90px 1fr auto auto auto",gap:8,alignItems:"center",background:"#1a1a24",borderRadius:9,padding:"9px 12px",border:`1px solid ${b.result==="W"?"#22c55e1a":"#ef44441a"}`,marginBottom:5}}>
                      <div style={{fontSize:10,color:"#6a6a80",fontFamily:"'DM Mono',monospace"}}>{b.round}</div>
                      <div style={{fontSize:13,color:"#d0d0e0"}}>vs <span style={{color:"#f0f0f5",fontWeight:500}}>{opp?opp.name:"Unknown"}</span></div>
                      <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:13,color:"#c9a84c",background:"#1e1a08",border:"1px solid #c9a84c33",borderRadius:5,padding:"1px 8px",whiteSpace:"nowrap"}}>{WIN_ICONS[b.code]||""} {b.code}</div>
                      <div style={{fontFamily:"'DM Mono',monospace",fontSize:13,color:b.result==="W"?"#38bdf8":"#f97316",fontWeight:600,whiteSpace:"nowrap",textAlign:"center"}}>{b.myScore}–{b.oppScore}</div>
                      <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:13,color:b.result==="W"?"#22c55e":"#ef4444",background:b.result==="W"?"#22c55e18":"#ef444418",border:`1px solid ${b.result==="W"?"#22c55e33":"#ef444433"}`,borderRadius:5,padding:"2px 9px",textAlign:"center"}}>{b.result}</div>
                    </div>
                  );
                })}
                <div style={{display:"flex",gap:8,marginTop:6}}>
                  {(()=>{const sc=evBouts.reduce((a,b)=>a+b.myScore,0),co=evBouts.reduce((a,b)=>a+b.oppScore,0),w=evBouts.filter(b=>b.result==="W").length;return(<><div style={{background:"#1a1a24",border:"1px solid #22223a",borderRadius:7,padding:"5px 12px",fontSize:11,color:"#7a7a96",fontFamily:"'DM Mono',monospace"}}>{w}W – {evBouts.length-w}L</div><div style={{background:"#0a1a10",border:"1px solid #22c55e22",borderRadius:7,padding:"5px 12px",fontSize:11,color:"#22c55e",fontFamily:"'DM Mono',monospace"}}>Scored: {sc}</div><div style={{background:"#1a0a0a",border:"1px solid #ef444422",borderRadius:7,padding:"5px 12px",fontSize:11,color:"#ef4444",fontFamily:"'DM Mono',monospace"}}>Conceded: {co}</div></>);})()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Admin Panel ───────────────────────────────────────────────────────────
function AdminPanel({data,setData,onClose}){
  const [section,setSection]=useState("clubs");
  const [msg,setMsg]=useState("");

  const notify=(m)=>{setMsg(m);setTimeout(()=>setMsg(""),3000);};
  const update=(patch)=>{ const nd={...data,...patch}; setData(nd); saveData(nd); };

  // CLUBS
  const [newClub,setNewClub]=useState("");
  const addClub=()=>{ if(!newClub.trim()) return; if(data.clubs.includes(newClub.trim())){notify("Club already exists");return;} update({clubs:[...data.clubs,newClub.trim()]}); setNewClub(""); notify("Club added!"); };
  const removeClub=(c)=>{ if(data.athletes.some(a=>a.club===c)){notify("Can't remove — athletes belong to this club");return;} update({clubs:data.clubs.filter(x=>x!==c)}); notify("Club removed"); };

  // ATHLETES
  const [newAth,setNewAth]=useState({name:"",club:data.clubs[0]||"",category:"Senior",weightClass:"74"});
  const addAthlete=()=>{ if(!newAth.name.trim()){notify("Enter a name");return;} update({athletes:[...data.athletes,{...newAth,id:uid(),name:newAth.name.trim()}]}); setNewAth({...newAth,name:""}); notify("Athlete added!"); };
  const removeAthlete=(id)=>{ update({athletes:data.athletes.filter(a=>a.id!==id),bouts:data.bouts.filter(b=>b.athlete1Id!==id&&b.athlete2Id!==id),placements:data.placements.filter(p=>p.athleteId!==id)}); notify("Athlete removed"); };
  const [athFilter,setAthFilter]=useState({category:"",club:""});

  // TOURNAMENTS
  const [newT,setNewT]=useState({name:"",date:"",type:"ranking_tournament"});
  const addTournament=()=>{ if(!newT.name.trim()){notify("Enter a name");return;} update({tournaments:[...data.tournaments,{...newT,id:uid(),name:newT.name.trim()}]}); setNewT({...newT,name:"",date:""}); notify("Tournament added!"); };
  const removeTournament=(id)=>{ update({tournaments:data.tournaments.filter(t=>t.id!==id),bouts:data.bouts.filter(b=>b.tournamentId!==id),placements:data.placements.filter(p=>p.tournamentId!==id)}); notify("Tournament removed"); };

  // PLACEMENTS (quick points)
  const [pl,setPl]=useState({tournamentId:"",athleteId:"",place:1});
  const addPlacement=()=>{
    if(!pl.tournamentId||!pl.athleteId){notify("Select tournament and athlete");return;}
    const exists=data.placements.find(p=>p.tournamentId===pl.tournamentId&&p.athleteId===pl.athleteId);
    if(exists){ update({placements:data.placements.map(p=>p.tournamentId===pl.tournamentId&&p.athleteId===pl.athleteId?{...p,place:parseInt(pl.place)}:p)}); notify("Placement updated!"); }
    else { update({placements:[...data.placements,{...pl,id:uid(),place:parseInt(pl.place)}]}); notify("Placement added!"); }
  };
  const removePlacement=(id)=>{ update({placements:data.placements.filter(p=>p.id!==id)}); notify("Removed"); };

  // BOUTS
  const [bout,setBout]=useState({tournamentId:"",athlete1Id:"",athlete2Id:"",round:ROUND_LABELS[0],code:"VPO1",score1:0,score2:0,winner:1});
  const addBout=()=>{
    if(!bout.tournamentId||!bout.athlete1Id||!bout.athlete2Id){notify("Select tournament and both athletes");return;}
    if(bout.athlete1Id===bout.athlete2Id){notify("Athletes must be different");return;}
    update({bouts:[...data.bouts,{...bout,id:uid(),score1:parseInt(bout.score1)||0,score2:parseInt(bout.score2)||0,winner:parseInt(bout.winner)}]});
    setBout({...bout,score1:0,score2:0});
    notify("Bout added!");
  };

  const sections=[["clubs","Clubs"],["athletes","Athletes"],["tournaments","Tournaments"],["placements","Placements"],["bouts","Bouts"]];

  const filteredAthletes = data.athletes.filter(a=>
    (!athFilter.category||a.category===athFilter.category)&&
    (!athFilter.club||a.club===athFilter.club)
  );

  return(
    <div style={{position:"fixed",inset:0,zIndex:999,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,0.85)",backdropFilter:"blur(8px)",padding:16}} onClick={onClose}>
      <div style={{background:"#12121a",border:"1px solid #2a2a3a",borderRadius:20,width:"100%",maxWidth:860,maxHeight:"94vh",overflow:"hidden",display:"flex",flexDirection:"column"}} onClick={e=>e.stopPropagation()}>
        {/* header */}
        <div style={{padding:"18px 24px",borderBottom:"1px solid #2a2a3a",display:"flex",alignItems:"center",justifyContent:"space-between",background:"linear-gradient(135deg,#1a0a0b,#12121a)"}}>
          <div>
            <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:22,letterSpacing:3,color:"#cc2936"}}>ADMIN PANEL</div>
            <div style={{fontSize:10,color:"#5a5a70",fontFamily:"'DM Mono',monospace",letterSpacing:2}}>BELGIAN WRESTLING FEDERATION</div>
          </div>
          <button onClick={onClose} style={{background:"#1e1e2a",border:"1px solid #2a2a3a",color:"#7a7a96",width:32,height:32,borderRadius:8,cursor:"pointer",fontSize:16}}>✕</button>
        </div>
        {/* nav */}
        <div style={{display:"flex",gap:4,padding:"12px 24px",borderBottom:"1px solid #2a2a3a",background:"#0e0e16",flexWrap:"wrap"}}>
          {sections.map(([id,lbl])=>(
            <button key={id} onClick={()=>setSection(id)} style={{padding:"7px 16px",background:section===id?"linear-gradient(135deg,#cc2936,#a01f2a)":"#1a1a24",border:section===id?"none":"1px solid #2a2a3a",borderRadius:8,cursor:"pointer",color:section===id?"#fff":"#7a7a96",fontFamily:"'DM Mono',monospace",fontSize:11,letterSpacing:1}}>{lbl}</button>
          ))}
          {msg&&<div style={{marginLeft:"auto",background:"#0a1a10",border:"1px solid #22c55e44",borderRadius:8,padding:"7px 14px",fontSize:11,color:"#22c55e",fontFamily:"'DM Mono',monospace"}}>{msg}</div>}
        </div>
        {/* body */}
        <div style={{overflowY:"auto",padding:"20px 24px",flex:1}}>

          {/* CLUBS */}
          {section==="clubs"&&(
            <div>
              <SectionTitle>Manage Clubs</SectionTitle>
              <Card style={{marginBottom:16}}>
                <div style={{display:"flex",gap:10,alignItems:"flex-end"}}>
                  <div style={{flex:1}}><Input label="New Club Name" value={newClub} onChange={e=>setNewClub(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addClub()} placeholder="e.g. Worstelclub Brugge"/></div>
                  <Btn onClick={addClub} style={{marginBottom:14}}>Add Club</Btn>
                </div>
              </Card>
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {data.clubs.map(c=>(
                  <div key={c} style={{background:"#1a1a24",border:"1px solid #22223a",borderRadius:10,padding:"12px 16px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                    <span style={{fontSize:14,color:"#d0d0e0"}}>{c}</span>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <span style={{fontSize:11,color:"#5a5a70",fontFamily:"'DM Mono',monospace"}}>{data.athletes.filter(a=>a.club===c).length} athletes</span>
                      <Btn variant="danger" small onClick={()=>removeClub(c)}>Remove</Btn>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ATHLETES */}
          {section==="athletes"&&(
            <div>
              <SectionTitle>Manage Athletes</SectionTitle>
              <Card style={{marginBottom:16}}>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                  <Input label="Full Name" value={newAth.name} onChange={e=>setNewAth({...newAth,name:e.target.value})} placeholder="First Last"/>
                  <Select label="Club" value={newAth.club} onChange={e=>setNewAth({...newAth,club:e.target.value})}>
                    {data.clubs.map(c=><option key={c} value={c}>{c}</option>)}
                  </Select>
                  <Select label="Age Category" value={newAth.category} onChange={e=>setNewAth({...newAth,category:e.target.value,weightClass:WEIGHT_CLASSES[e.target.value][0]})}>
                    {AGE_CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
                  </Select>
                  <Select label="Weight Class (kg)" value={newAth.weightClass} onChange={e=>setNewAth({...newAth,weightClass:e.target.value})}>
                    {WEIGHT_CLASSES[newAth.category].map(w=><option key={w} value={w}>{w}kg</option>)}
                  </Select>
                </div>
                <Btn onClick={addAthlete}>Add Athlete</Btn>
              </Card>
              {/* filter */}
              <div style={{display:"flex",gap:10,marginBottom:12}}>
                <select value={athFilter.category} onChange={e=>setAthFilter({...athFilter,category:e.target.value})} style={{background:"#1a1a24",border:"1px solid #2a2a3a",borderRadius:8,padding:"7px 12px",color:"#f0f0f5",fontSize:12,fontFamily:"'DM Sans',sans-serif"}}>
                  <option value="">All Categories</option>
                  {AGE_CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
                </select>
                <select value={athFilter.club} onChange={e=>setAthFilter({...athFilter,club:e.target.value})} style={{background:"#1a1a24",border:"1px solid #2a2a3a",borderRadius:8,padding:"7px 12px",color:"#f0f0f5",fontSize:12,fontFamily:"'DM Sans',sans-serif"}}>
                  <option value="">All Clubs</option>
                  {data.clubs.map(c=><option key={c} value={c}>{c}</option>)}
                </select>
                <div style={{fontSize:12,color:"#5a5a70",fontFamily:"'DM Mono',monospace",alignSelf:"center"}}>{filteredAthletes.length} athletes</div>
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:6}}>
                {filteredAthletes.length===0&&<div style={{color:"#5a5a70",fontSize:13}}>No athletes yet. Add one above.</div>}
                {filteredAthletes.map(a=>(
                  <div key={a.id} style={{background:"#1a1a24",border:"1px solid #22223a",borderRadius:10,padding:"11px 16px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                    <div>
                      <span style={{fontSize:14,color:"#d0d0e0",fontWeight:500}}>{a.name}</span>
                      <span style={{fontSize:11,color:"#5a5a70",marginLeft:10,fontFamily:"'DM Mono',monospace"}}>{a.category} · {a.weightClass}kg · {a.club}</span>
                    </div>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <span style={{fontSize:13,color:"#c9a84c",fontFamily:"'Bebas Neue',sans-serif"}}>{getAthletePoints(a.id,data.placements,data.bouts,data.tournaments)} pts</span>
                      <Btn variant="danger" small onClick={()=>removeAthlete(a.id)}>Remove</Btn>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TOURNAMENTS */}
          {section==="tournaments"&&(
            <div>
              <SectionTitle>Manage Tournaments</SectionTitle>
              <Card style={{marginBottom:16}}>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12}}>
                  <Input label="Tournament Name" value={newT.name} onChange={e=>setNewT({...newT,name:e.target.value})} placeholder="e.g. Antwerp Open 2026"/>
                  <Input label="Date" type="date" value={newT.date} onChange={e=>setNewT({...newT,date:e.target.value})}/>
                  <Select label="Type" value={newT.type} onChange={e=>setNewT({...newT,type:e.target.value})}>
                    <option value="ranking_tournament">Ranking Tournament</option>
                    <option value="belgian_champs">Belgian Championships</option>
                  </Select>
                </div>
                <Btn onClick={addTournament}>Add Tournament</Btn>
              </Card>
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {data.tournaments.length===0&&<div style={{color:"#5a5a70",fontSize:13}}>No tournaments yet.</div>}
                {data.tournaments.sort((a,b)=>b.date.localeCompare(a.date)).map(t=>(
                  <div key={t.id} style={{background:"#1a1a24",border:"1px solid #22223a",borderRadius:10,padding:"12px 16px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                    <div>
                      <span style={{fontSize:14,color:"#d0d0e0",fontWeight:500}}>{t.name}</span>
                      <span style={{fontSize:11,color:"#5a5a70",marginLeft:10,fontFamily:"'DM Mono',monospace"}}>{t.date} · {t.type==="belgian_champs"?"🏆 BE Champs":"🥋 Ranking"}</span>
                    </div>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <span style={{fontSize:11,color:"#5a5a70",fontFamily:"'DM Mono',monospace"}}>{data.placements.filter(p=>p.tournamentId===t.id).length} results</span>
                      <Btn variant="danger" small onClick={()=>removeTournament(t.id)}>Remove</Btn>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PLACEMENTS */}
          {section==="placements"&&(
            <div>
              <SectionTitle>Final Placements</SectionTitle>
              <div style={{fontSize:12,color:"#7a7a96",marginBottom:16,lineHeight:1.7}}>Use this to quickly assign ranking points based on final placement (1st, 2nd, 3rd etc.).</div>
              <Card style={{marginBottom:16}}>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12}}>
                  <Select label="Tournament" value={pl.tournamentId} onChange={e=>setPl({...pl,tournamentId:e.target.value})}>
                    <option value="">Select...</option>
                    {data.tournaments.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
                  </Select>
                  <Select label="Athlete" value={pl.athleteId} onChange={e=>setPl({...pl,athleteId:e.target.value})}>
                    <option value="">Select...</option>
                    {data.athletes.map(a=><option key={a.id} value={a.id}>{a.name} ({a.category} {a.weightClass}kg)</option>)}
                  </Select>
                  <Select label="Place" value={pl.place} onChange={e=>setPl({...pl,place:e.target.value})}>
                    {[1,2,3,4,5,6,7,8].map(n=><option key={n} value={n}>{n}{n===1?"st":n===2?"nd":n===3?"rd":"th"} place</option>)}
                    <option value="9">Other (participant)</option>
                  </Select>
                </div>
                <Btn onClick={addPlacement}>Save Placement</Btn>
              </Card>
              <div style={{display:"flex",flexDirection:"column",gap:6}}>
                {data.placements.length===0&&<div style={{color:"#5a5a70",fontSize:13}}>No placements yet.</div>}
                {data.placements.map(p=>{
                  const a=data.athletes.find(x=>x.id===p.athleteId);
                  const t=data.tournaments.find(x=>x.id===p.tournamentId);
                  const sys=t?POINTS_SYSTEM[t.type]:null;
                  const pts=sys?(p.place===1?sys[1]:p.place===2?sys[2]:p.place===3?sys[3]:p.place<=5?sys["4-5"]:sys.other):0;
                  return(
                    <div key={p.id} style={{background:"#1a1a24",border:"1px solid #22223a",borderRadius:10,padding:"10px 16px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                      <div>
                        <span style={{fontSize:13,color:"#d0d0e0",fontWeight:500}}>{a?.name||"?"}</span>
                        <span style={{fontSize:11,color:"#5a5a70",marginLeft:8,fontFamily:"'DM Mono',monospace"}}>{t?.name||"?"} · {p.place}{p.place===1?"st":p.place===2?"nd":p.place===3?"rd":"th"} place</span>
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <span style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:18,color:"#c9a84c"}}>{pts} pts</span>
                        <Btn variant="danger" small onClick={()=>removePlacement(p.id)}>✕</Btn>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* BOUTS */}
          {section==="bouts"&&(
            <div>
              <SectionTitle>Bout by Bout Entry</SectionTitle>
              <div style={{fontSize:12,color:"#7a7a96",marginBottom:16,lineHeight:1.7}}>Enter individual match results with scores and result codes.</div>
              <Card style={{marginBottom:16}}>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                  <Select label="Tournament" value={bout.tournamentId} onChange={e=>setBout({...bout,tournamentId:e.target.value})}>
                    <option value="">Select...</option>
                    {data.tournaments.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
                  </Select>
                  <Select label="Round" value={bout.round} onChange={e=>setBout({...bout,round:e.target.value})}>
                    {ROUND_LABELS.map(r=><option key={r} value={r}>{r}</option>)}
                  </Select>
                  <Select label="Athlete 1 (Red)" value={bout.athlete1Id} onChange={e=>setBout({...bout,athlete1Id:e.target.value})}>
                    <option value="">Select...</option>
                    {data.athletes.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
                  </Select>
                  <Select label="Athlete 2 (Blue)" value={bout.athlete2Id} onChange={e=>setBout({...bout,athlete2Id:e.target.value})}>
                    <option value="">Select...</option>
                    {data.athletes.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
                  </Select>
                  <Select label="Result Code" value={bout.code} onChange={e=>setBout({...bout,code:e.target.value})}>
                    {Object.entries(RESULT_CODES).map(([code,rc])=><option key={code} value={code}>{rc.label} — {rc.desc}</option>)}
                  </Select>
                  <Select label="Winner" value={bout.winner} onChange={e=>setBout({...bout,winner:parseInt(e.target.value)})}>
                    <option value={1}>Athlete 1 wins</option>
                    <option value={2}>Athlete 2 wins</option>
                  </Select>
                  <Input label="Score Athlete 1" type="number" min="0" value={bout.score1} onChange={e=>setBout({...bout,score1:e.target.value})}/>
                  <Input label="Score Athlete 2" type="number" min="0" value={bout.score2} onChange={e=>setBout({...bout,score2:e.target.value})}/>
                </div>
                <Btn onClick={addBout}>Add Bout</Btn>
              </Card>
              <div style={{display:"flex",flexDirection:"column",gap:6}}>
                {data.bouts.length===0&&<div style={{color:"#5a5a70",fontSize:13}}>No bouts yet.</div>}
                {[...data.bouts].reverse().slice(0,30).map(b=>{
                  const a1=data.athletes.find(a=>a.id===b.athlete1Id);
                  const a2=data.athletes.find(a=>a.id===b.athlete2Id);
                  const t=data.tournaments.find(t=>t.id===b.tournamentId);
                  return(
                    <div key={b.id} style={{background:"#1a1a24",border:"1px solid #22223a",borderRadius:10,padding:"10px 14px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                      <div style={{fontSize:13,color:"#d0d0e0"}}>
                        <span style={{color:b.winner===1?"#22c55e":"#f0f0f5"}}>{a1?.name||"?"}</span>
                        <span style={{color:"#5a5a70",margin:"0 8px"}}>{b.score1}–{b.score2}</span>
                        <span style={{color:b.winner===2?"#22c55e":"#f0f0f5"}}>{a2?.name||"?"}</span>
                        <span style={{fontSize:11,color:"#5a5a70",marginLeft:10,fontFamily:"'DM Mono',monospace"}}>{b.code} · {b.round} · {t?.name||"?"}</span>
                      </div>
                      <Btn variant="danger" small onClick={()=>update({bouts:data.bouts.filter(x=>x.id!==b.id)})}>✕</Btn>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Team Ranking ──────────────────────────────────────────────────────────
function TeamRanking({data}){
  const [catTab,setCatTab]=useState("Overall");
  const cats=["Overall",...AGE_CATEGORIES];
  const {clubs,athletes,placements,bouts,tournaments}=data;

  const ranked=clubs.map(club=>{
    const pts=getClubPoints(club,athletes,placements,bouts,tournaments,catTab==="Overall"?null:catTab);
    const athCount=athletes.filter(a=>a.club===club&&(catTab==="Overall"||a.category===catTab)).length;
    return{club,pts,athCount};
  }).sort((a,b)=>b.pts-a.pts).map((c,i)=>({...c,rank:i+1}));

  return(
    <div>
      <div style={{display:"flex",gap:4,marginBottom:24,background:"#16161f",border:"1px solid #2a2a3a",borderRadius:12,padding:5}}>
        {cats.map(cat=>(
          <button key={cat} onClick={()=>setCatTab(cat)} style={{flex:1,padding:"10px 0",background:catTab===cat?"linear-gradient(135deg,#c9a84c,#a07828)":"transparent",border:"none",borderRadius:8,cursor:"pointer",fontFamily:"'Bebas Neue',sans-serif",fontSize:15,letterSpacing:2,color:catTab===cat?"#0a0a0f":"#5a5a70"}}>{cat}</button>
        ))}
      </div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
        <div>
          <h2 style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:28,letterSpacing:3,margin:0,color:"#f0f0f5"}}>Team Ranking · {catTab}</h2>
          <div style={{fontSize:11,color:"#7a7a96",fontFamily:"'DM Mono',monospace",letterSpacing:2,marginTop:2}}>SEASON 2025–2026 · COMBINED RANKING POINTS</div>
        </div>
      </div>
      {ranked.length>=3&&(
        <div style={{display:"grid",gridTemplateColumns:"1fr 1.2fr 1fr",gap:10,marginBottom:16}}>
          {[ranked[1],ranked[0],ranked[2]].map((c,i)=>{
            const rk=i===1?1:i===0?2:3;
            return(
              <div key={c.club} style={{background:rk===1?"linear-gradient(145deg,#1a160a,#1e1a08)":"linear-gradient(145deg,#141420,#16161f)",border:`1px solid ${medalColors[rk]}44`,borderRadius:14,padding:"20px 16px",textAlign:"center",transform:`scale(${rk===1?1.05:0.97})`,position:"relative",overflow:"hidden"}}>
                {rk===1&&<div style={{position:"absolute",top:0,left:0,right:0,height:3,background:"linear-gradient(90deg,transparent,#c9a84c,transparent)"}}/>}
                <div style={{fontSize:28,marginBottom:6}}>{rk===1?"🥇":rk===2?"🥈":"🥉"}</div>
                <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:17,letterSpacing:1,color:"#f0f0f5",marginBottom:4}}>{c.club}</div>
                <div style={{fontSize:11,color:"#7a7a96",marginBottom:10}}>{c.athCount} athletes</div>
                <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:32,color:medalColors[rk],lineHeight:1}}>{c.pts}</div>
                <div style={{fontSize:10,color:"#7a7a96",fontFamily:"'DM Mono',monospace",letterSpacing:2}}>POINTS</div>
              </div>
            );
          })}
        </div>
      )}
      <div style={{background:"#16161f",border:"1px solid #2a2a3a",borderRadius:14,overflow:"hidden"}}>
        <div style={{display:"grid",gridTemplateColumns:"52px 1fr 80px 90px",padding:"10px 20px",borderBottom:"1px solid #2a2a3a",background:"#121218"}}>
          {["#","Club","Athletes","Points"].map(h=><div key={h} style={{fontSize:10,color:"#7a7a96",letterSpacing:2,textTransform:"uppercase",fontFamily:"'DM Mono',monospace",textAlign:h==="Points"?"right":"left"}}>{h}</div>)}
        </div>
        {ranked.map((c,idx)=>(
          <div key={c.club} style={{display:"grid",gridTemplateColumns:"52px 1fr 80px 90px",padding:"14px 20px",borderBottom:idx<ranked.length-1?"1px solid #1a1a24":"none",background:idx%2===0?"transparent":"#13131c",alignItems:"center"}}>
            <RankBadge rank={c.rank}/>
            <div style={{fontWeight:500,fontSize:14,color:"#d0d0e0"}}>{c.club}</div>
            <div style={{fontSize:13,color:"#7a7a96",fontFamily:"'DM Mono',monospace"}}>{c.athCount}</div>
            <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:22,color:c.rank===1?"#c9a84c":c.rank<=3?"#d0d0e0":"#6a6a80",textAlign:"right"}}>{c.pts}</div>
          </div>
        ))}
        {ranked.length===0&&<div style={{padding:"24px 20px",color:"#5a5a70",fontSize:13}}>No clubs or points yet. Add athletes and results in the admin panel.</div>}
      </div>
    </div>
  );
}

// ── Main Ranking View ─────────────────────────────────────────────────────
function RankingView({data,onSelectAthlete}){
  const [activeCategory,setActiveCategory]=useState("Senior");
  const [activeWeight,setActiveWeight]=useState("P4P");
  const weights=WEIGHT_CLASSES[activeCategory];
  const isP4P=activeWeight==="P4P";

  const buildP4P=(cat)=>{
    const seen={};
    WEIGHT_CLASSES[cat].forEach(w=>{
      data.athletes.filter(a=>a.category===cat&&a.weightClass===w).forEach(a=>{
        const pts=getAthletePoints(a.id,data.placements,data.bouts,data.tournaments);
        if(!seen[a.id]||seen[a.id].points<pts) seen[a.id]={...a,points:pts,weightClass:w};
      });
    });
    return Object.values(seen).sort((a,b)=>b.points-a.points).map((a,i)=>({...a,rank:i+1}));
  };

  const athletes = isP4P
    ? buildP4P(activeCategory)
    : data.athletes.filter(a=>a.category===activeCategory&&a.weightClass===activeWeight)
        .map(a=>({...a,points:getAthletePoints(a.id,data.placements,data.bouts,data.tournaments)}))
        .sort((a,b)=>b.points-a.points).map((a,i)=>({...a,rank:i+1}));

  return(
    <>
      <div style={{display:"flex",gap:4,marginBottom:24,background:"#16161f",border:"1px solid #2a2a3a",borderRadius:12,padding:5}}>
        {AGE_CATEGORIES.map(cat=>(
          <button key={cat} onClick={()=>{setActiveCategory(cat);setActiveWeight("P4P");}} style={{flex:1,padding:"10px 0",background:activeCategory===cat?"linear-gradient(135deg,#c9a84c,#a07828)":"transparent",border:"none",borderRadius:8,cursor:"pointer",fontFamily:"'Bebas Neue',sans-serif",fontSize:17,letterSpacing:2,color:activeCategory===cat?"#0a0a0f":"#5a5a70"}}>{cat}</button>
        ))}
      </div>
      <div style={{marginBottom:28}}>
        <div style={{fontSize:10,color:"#7a7a96",letterSpacing:3,textTransform:"uppercase",fontFamily:"'DM Mono',monospace",marginBottom:10}}>View</div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
          <button onClick={()=>setActiveWeight("P4P")} style={{background:isP4P?"linear-gradient(135deg,#cc2936,#a01f2a)":"#16161f",border:`1px solid ${isP4P?"#cc2936":"#2a2a3a"}`,color:isP4P?"#fff":"#7a7a96",padding:"7px 18px",borderRadius:8,cursor:"pointer",fontFamily:"'Bebas Neue',sans-serif",fontSize:15,letterSpacing:2,boxShadow:isP4P?"0 0 16px #cc293640":"none"}}>P4P</button>
          <div style={{width:1,height:28,background:"#2a2a3a"}}/>
          {weights.map(w=>(
            <button key={w} onClick={()=>setActiveWeight(w)} style={{background:activeWeight===w?"#c9a84c":"#16161f",border:`1px solid ${activeWeight===w?"#c9a84c":"#2a2a3a"}`,color:activeWeight===w?"#0a0a0f":"#7a7a96",padding:"7px 14px",borderRadius:8,cursor:"pointer",fontFamily:"'Bebas Neue',sans-serif",fontSize:16,letterSpacing:1,minWidth:52,textAlign:"center"}}>{w}</button>
          ))}
        </div>
      </div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
        <div>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <h2 style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:28,letterSpacing:3,margin:0,color:"#f0f0f5"}}>{activeCategory} · {isP4P?"Pound for Pound":`${activeWeight}kg`}</h2>
            {isP4P&&<span style={{background:"linear-gradient(135deg,#cc2936,#a01f2a)",color:"#fff",fontFamily:"'Bebas Neue',sans-serif",fontSize:11,letterSpacing:2,padding:"3px 10px",borderRadius:6}}>OVERALL</span>}
          </div>
          <div style={{fontSize:11,color:"#7a7a96",fontFamily:"'DM Mono',monospace",letterSpacing:2,marginTop:2}}>SEASON 2025–2026 · FREESTYLE · {athletes.length} ATHLETES · <span style={{color:"#6a8aaa"}}>CLICK NAME FOR PROFILE</span></div>
        </div>
      </div>
      {athletes.length>=3&&(
        <div style={{display:"grid",gridTemplateColumns:"1fr 1.2fr 1fr",gap:10,marginBottom:16}}>
          {[athletes[1],athletes[0],athletes[2]].map((a,i)=>{
            const rk=i===1?1:i===0?2:3;
            return(
              <div key={a.id} onClick={()=>onSelectAthlete(a)} style={{background:rk===1?"linear-gradient(145deg,#1a160a,#1e1a08)":"linear-gradient(145deg,#141420,#16161f)",border:`1px solid ${medalColors[rk]}44`,borderRadius:14,padding:"20px 16px",textAlign:"center",transform:`scale(${rk===1?1.05:0.97})`,position:"relative",overflow:"hidden",cursor:"pointer"}}>
                {rk===1&&<div style={{position:"absolute",top:0,left:0,right:0,height:3,background:"linear-gradient(90deg,transparent,#c9a84c,transparent)"}}/>}
                <div style={{fontSize:28,marginBottom:4}}>{rk===1?"🥇":rk===2?"🥈":"🥉"}</div>
                <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:19,letterSpacing:1,color:"#f0f0f5",marginBottom:2}}>{a.name}</div>
                <div style={{fontSize:11,color:"#7a7a96",marginBottom:isP4P?6:12}}>{a.club}</div>
                {isP4P&&<div style={{fontSize:11,color:"#c9a84c",fontFamily:"'DM Mono',monospace",marginBottom:8}}>{a.weightClass}kg</div>}
                <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:32,color:medalColors[rk],lineHeight:1}}>{a.points}</div>
                <div style={{fontSize:10,color:"#7a7a96",fontFamily:"'DM Mono',monospace",letterSpacing:2}}>POINTS</div>
              </div>
            );
          })}
        </div>
      )}
      <div style={{background:"#16161f",border:"1px solid #2a2a3a",borderRadius:14,overflow:"hidden"}}>
        <div style={{display:"grid",gridTemplateColumns:isP4P?"52px 1fr 1fr 80px 90px":"52px 1fr 1fr 90px",padding:"10px 20px",borderBottom:"1px solid #2a2a3a",background:"#121218"}}>
          {(isP4P?["#","Athlete","Club","Weight","Points"]:["#","Athlete","Club","Points"]).map(h=>(
            <div key={h} style={{fontSize:10,color:"#7a7a96",letterSpacing:2,textTransform:"uppercase",fontFamily:"'DM Mono',monospace",textAlign:h==="Points"?"right":"left"}}>{h}</div>
          ))}
        </div>
        {athletes.length===0&&<div style={{padding:"24px 20px",color:"#5a5a70",fontSize:13}}>No athletes in this category yet. Add them via the admin panel.</div>}
        {athletes.map((a,idx)=>(
          <div key={a.id} onClick={()=>onSelectAthlete(a)}
            style={{display:"grid",gridTemplateColumns:isP4P?"52px 1fr 1fr 80px 90px":"52px 1fr 1fr 90px",padding:"14px 20px",borderBottom:idx<athletes.length-1?"1px solid #1a1a24":"none",background:idx%2===0?"transparent":"#13131c",alignItems:"center",cursor:"pointer"}}
            onMouseEnter={e=>e.currentTarget.style.background="#1e1e2c"}
            onMouseLeave={e=>e.currentTarget.style.background=idx%2===0?"transparent":"#13131c"}>
            <RankBadge rank={a.rank}/>
            <div style={{fontWeight:500,fontSize:14,color:"#93b4ff",textDecoration:"underline",textDecorationColor:"#93b4ff44",textUnderlineOffset:3}}>{a.name}</div>
            <div style={{fontSize:12,color:"#7a7a96"}}>{a.club}</div>
            {isP4P&&<div style={{fontSize:13,color:"#c9a84c",fontFamily:"'DM Mono',monospace"}}>{a.weightClass}kg</div>}
            <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:22,color:a.rank===1?"#c9a84c":a.rank<=3?"#d0d0e0":"#6a6a80",textAlign:"right"}}>{a.points}</div>
          </div>
        ))}
      </div>
    </>
  );
}

// ── Login ─────────────────────────────────────────────────────────────────
function AdminLogin({onSuccess}){
  const [pw,setPw]=useState("");
  const [err,setErr]=useState(false);
  const attempt=()=>{ if(pw===ADMIN_PASSWORD){onSuccess();}else{setErr(true);setTimeout(()=>setErr(false),2000);} };
  return(
    <div style={{position:"fixed",inset:0,zIndex:998,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,0.85)",backdropFilter:"blur(8px)"}} onClick={()=>{}}>
      <div style={{background:"#16161f",border:"1px solid #2a2a3a",borderRadius:16,padding:"32px 36px",width:320,textAlign:"center"}}>
        <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:22,letterSpacing:3,color:"#cc2936",marginBottom:4}}>ADMIN ACCESS</div>
        <div style={{fontSize:12,color:"#7a7a96",marginBottom:24,fontFamily:"'DM Mono',monospace"}}>Enter password to continue</div>
        <input type="password" value={pw} onChange={e=>setPw(e.target.value)} onKeyDown={e=>e.key==="Enter"&&attempt()} placeholder="Password" style={{width:"100%",background:"#1a1a24",border:`1px solid ${err?"#cc2936":"#2a2a3a"}`,borderRadius:8,padding:"10px 14px",color:"#f0f0f5",fontSize:14,fontFamily:"'DM Sans',sans-serif",outline:"none",boxSizing:"border-box",marginBottom:12}}/>
        {err&&<div style={{fontSize:12,color:"#cc2936",marginBottom:10,fontFamily:"'DM Mono',monospace"}}>Incorrect password</div>}
        <Btn onClick={attempt} style={{width:"100%"}}>Login</Btn>
      </div>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────
export default function App(){
  const [data,setData]=useState(()=>loadData());
  const [activeTab,setActiveTab]=useState("ranking");
  const [selectedAthlete,setSelectedAthlete]=useState(null);
  const [showAdmin,setShowAdmin]=useState(false);
  const [showLogin,setShowLogin]=useState(false);
  const [adminAuth,setAdminAuth]=useState(false);

  const openAdmin=()=>{ if(adminAuth){setShowAdmin(true);}else{setShowLogin(true);} };

  // Secret URL: if ?admin is in the URL, open admin login automatically
  useEffect(()=>{
    if(window.location.search.includes("admin")){
      openAdmin();
      // Clean the URL so it doesn't show ?admin in the address bar
      window.history.replaceState({},"",window.location.pathname);
    }
  },[]);

  const tabs=[["ranking","Ranking"],["teams","Team Ranking"],["points","Points"],["about","About"]];

  return(
    <div style={{minHeight:"100vh",background:"#0a0a0f",fontFamily:"'DM Sans',sans-serif",color:"#f0f0f5"}}>
      <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet"/>

      {showLogin&&<AdminLogin onSuccess={()=>{setAdminAuth(true);setShowLogin(false);setShowAdmin(true);}}/>}
      {showAdmin&&<AdminPanel data={data} setData={setData} onClose={()=>setShowAdmin(false)}/>}
      {selectedAthlete&&<AthleteModal athlete={selectedAthlete} data={data} onClose={()=>setSelectedAthlete(null)}/>}

      {/* Header */}
      <div style={{background:"linear-gradient(180deg,#0d0d14 0%,#111118 100%)",borderBottom:"1px solid #1e1e2a",position:"sticky",top:0,zIndex:100,backdropFilter:"blur(12px)"}}>
        <div style={{maxWidth:1100,margin:"0 auto",padding:"0 24px"}}>
          <div style={{display:"flex",alignItems:"center",gap:16,padding:"14px 0"}}>
            <div>
              <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:20,letterSpacing:2,color:"#f0f0f5",lineHeight:1.1}}>Belgian Wrestling Federation</div>
              <div style={{fontSize:10,color:"#7a7a96",letterSpacing:3,textTransform:"uppercase",fontFamily:"'DM Mono',monospace"}}>National Ranking System · Freestyle</div>
            </div>
            <div style={{marginLeft:"auto",display:"flex",gap:8,flexWrap:"wrap"}}>
              {tabs.map(([id,lbl])=>(
                <button key={id} onClick={()=>setActiveTab(id)} style={{background:activeTab===id?"linear-gradient(135deg,#cc2936,#a01f2a)":"transparent",border:activeTab===id?"none":"1px solid #2a2a3a",color:activeTab===id?"#fff":"#7a7a96",padding:"7px 14px",borderRadius:7,cursor:"pointer",fontSize:12,fontFamily:"'DM Mono',monospace",letterSpacing:1,textTransform:"uppercase"}}>{lbl}</button>
              ))}

            </div>
          </div>
        </div>
      </div>

      <div style={{maxWidth:1100,margin:"0 auto",padding:"32px 24px"}}>
        {activeTab==="ranking"&&<RankingView data={data} onSelectAthlete={setSelectedAthlete}/>}
        {activeTab==="teams"&&<TeamRanking data={data}/>}
        {activeTab==="points"&&(
          <div>
            <h2 style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:32,letterSpacing:3,marginBottom:8,color:"#f0f0f5"}}>Points System</h2>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:24}}>
              {[{label:"🏆 Belgian Championships",type:"belgian_champs",hi:true},{label:"🥋 Ranking Tournament",type:"ranking_tournament",hi:false}].map(({label,type,hi})=>(
                <div key={type} style={{background:hi?"linear-gradient(135deg,#1a1a10,#1e1a08)":"#16161f",border:`1px solid ${hi?"#c9a84c44":"#2a2a3a"}`,borderRadius:12,overflow:"hidden"}}>
                  <div style={{padding:"12px 16px",background:hi?"linear-gradient(90deg,#c9a84c22,transparent)":"transparent",borderBottom:`1px solid ${hi?"#c9a84c33":"#2a2a3a"}`,fontFamily:"'Bebas Neue',sans-serif",letterSpacing:1,color:hi?"#c9a84c":"#7a7a96",fontSize:13}}>{label}</div>
                  {Object.entries(POINTS_SYSTEM[type]).map(([place,pts])=>(
                    <div key={place} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"9px 16px",borderBottom:"1px solid #1e1e2a"}}>
                      <span style={{color:"#9090a8",fontSize:13,fontFamily:"'DM Mono',monospace"}}>{place==="4-5"?"4th / 5th":place==="other"?"Other":`${place}${["st","nd","rd"][+place-1]||"th"} place`}</span>
                      <span style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:18,color:pts>=100?"#c9a84c":pts>=50?"#f0f0f5":"#7a7a96"}}>{pts} <span style={{fontSize:11,color:"#5a5a70"}}>PTS</span></span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div style={{background:"#16161f",border:"1px solid #2a2a3a",borderRadius:12,padding:20}}>
              <div style={{fontFamily:"'Bebas Neue',sans-serif",letterSpacing:2,color:"#c9a84c",fontSize:14,marginBottom:12}}>UWW CLASSIFICATION POINTS</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                {Object.entries(RESULT_CODES).map(([code,rc])=>(
                  <div key={code} style={{background:"#1a1a24",border:"1px solid #22223a",borderRadius:8,padding:"10px 14px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                    <div><span style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:14,color:"#c9a84c",marginRight:8}}>{rc.label}</span><span style={{fontSize:11,color:"#6a6a80"}}>{rc.desc}</span></div>
                    <span style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:20,color:rc.classif>=5?"#22c55e":rc.classif>=4?"#c9a84c":"#38bdf8"}}>{rc.classif}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        {activeTab==="about"&&(
          <div style={{maxWidth:720}}>
            <div style={{background:"linear-gradient(135deg,#1a0a0b,#160810)",border:"1px solid #cc293633",borderRadius:14,padding:"28px 32px",marginBottom:24}}>
              <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:11,letterSpacing:4,color:"#cc2936",marginBottom:8}}>ABOUT</div>
              <h2 style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:34,letterSpacing:2,margin:"0 0 16px",color:"#f0f0f5",lineHeight:1.1}}>BWF National Ranking System</h2>
              <p style={{color:"#b0b0c8",lineHeight:1.8,fontSize:14,margin:0}}>The Belgian Wrestling Federation National Ranking System tracks Belgian freestyle wrestlers across all age categories and weight classes throughout the season.</p>
            </div>
            {[
              {title:"Age Categories",icon:"🏷️",text:"U15 (38–85kg), U17 (45–110kg), U20 (57–125kg), Senior (57–125kg). Each uses official UWW weight classes."},
              {title:"How Points Work",icon:"⚙️",text:"Athletes earn ranking points at the Belgian Championships and official Ranking Tournaments. Belgian Champs award higher points. All points contribute to a running season total."},
              {title:"P4P Ranking",icon:"👑",text:"Each category has a Pound for Pound ranking across all weight classes, based on each athlete's highest points in any single weight class."},
              {title:"Team Ranking",icon:"🏟️",text:"Club team rankings are calculated by adding up all ranking points earned by athletes from that club. Available overall and per age category."},
              {title:"Athlete Profiles",icon:"📋",text:"Click any athlete name to see full bout history, per-match scores, UWW result codes, season totals for technical points scored and conceded."},
            ].map((s,i)=>(
              <div key={i} style={{background:"#16161f",border:"1px solid #2a2a3a",borderRadius:12,padding:"20px 24px",marginBottom:12}}>
                <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                  <span style={{fontSize:20}}>{s.icon}</span>
                  <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:18,letterSpacing:2,color:"#f0f0f5"}}>{s.title}</div>
                </div>
                <p style={{color:"#9090a8",lineHeight:1.8,fontSize:13,margin:0}}>{s.text}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{borderTop:"1px solid #1e1e2a",marginTop:60,padding:"20px 24px",textAlign:"center"}}>
        <div style={{fontSize:11,color:"#3a3a50",fontFamily:"'DM Mono',monospace",letterSpacing:2}}>© 2026 BELGIAN WRESTLING FEDERATION · NATIONAL RANKING SYSTEM · ALL RIGHTS RESERVED</div>
      </div>
    </div>
  );
}