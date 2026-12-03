export const kinds = ['sunny','cloudy','rainy','windy','snowy','stormy'];
export const towns = [
  {
    "id": "tripoli",
    "name": "Tripoli",
    "lat": 34.43352,
    "lon": 35.84415,
    "x": 393.1,
    "y": 80.5
  },
  {
    "id": "byblos",
    "name": "Byblos",
    "lat": 34.12111,
    "lon": 35.64806,
    "x": 347.0,
    "y": 168.3
  },
  {
    "id": "beirut",
    "name": "Beirut",
    "lat": 33.89332,
    "lon": 35.50157,
    "x": 312.6,
    "y": 232.3
  },
  {
    "id": "sidon",
    "name": "Sidon",
    "lat": 33.55751,
    "lon": 35.37148,
    "x": 282.0,
    "y": 326.7
  },
  {
    "id": "tyre",
    "name": "Tyre",
    "lat": 33.27333,
    "lon": 35.19389,
    "x": 240.3,
    "y": 406.5
  },
  {
    "id": "baalbek",
    "name": "Baalbek",
    "lat": 34.00583,
    "lon": 36.21806,
    "x": 480.9,
    "y": 200.7
  },
  {
    "id": "zahle",
    "name": "Zahle",
    "lat": 33.84675,
    "lon": 35.90203,
    "x": 406.7,
    "y": 245.4
  },
  {
    "id": "rashaya",
    "name": "Rashaya",
    "lat": 33.50142,
    "lon": 35.84488,
    "x": 393.2,
    "y": 342.4
  },
  {
    "id": "school",
    "name": "Rawafid School",
    "lat": 33.57237,
    "lon": 35.81508,
    "x": 386.2,
    "y": 322.5
  }
];
export const titleCase = word => word.charAt(0).toUpperCase()+word.slice(1);
export const dayFormatter = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Beirut',year:'numeric',month:'2-digit',day:'2-digit'});
export function dayKey(instant=new Date()) {
  const part = Object.fromEntries(dayFormatter.formatToParts(instant).map(p=>[p.type,p.value]));
  return [part.year,part.month,part.day].join('-');
}
export function fullDate(day) {
  return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Beirut',weekday:'long',year:'numeric',month:'long',day:'numeric'}).format(new Date(day+'T12:00:00Z'));
}
export function validItems(value) {
  if (!Array.isArray(value)) return [];
  const ids = new Set();
  return value.filter(item=>{
    if (!item || typeof item.id!=='string' || !/^[a-zA-Z0-9-]{1,80}$/.test(item.id) || ids.has(item.id) || !kinds.includes(item.kind)) return false;
    if (![item.x,item.y].every(Number.isFinite) || item.x<0 || item.x>760 || item.y<0 || item.y>510) return false;
    if(item.town && !towns.some(town=>town.id===item.town)) return false;
    ids.add(item.id);
    return true;
  }).map(({id,kind,x,y,town})=>({id,kind,x,y,town:town||null}));
}
export function applyPlacement(items,pick,point,town=null,id='') {
  const moved = pick.id ? items.find(item=>item.id===pick.id) : null;
  const existing = town ? items.find(item=>item.town===town.id) : null;
  const token={id:moved?.id||existing?.id||id,kind:pick.kind,x:town?.x??point.x,y:town?.y??point.y,town:town?.id||null};
  const result=items.filter(item=>item.id!==existing?.id || item.id===token.id);
  const index=result.findIndex(item=>item.id===token.id);
  if(index>=0) result[index]=token;
  else result.push(token);
  return {items:result,token};
}
export function reportSentence(item) {
  const town=towns.find(t=>t.id===item.town);
  if(town?.id==='school') return 'It is '+item.kind+' at Rawafid School.';
  return 'It is '+item.kind+(town?' in '+town.name:' here')+'.';
}
